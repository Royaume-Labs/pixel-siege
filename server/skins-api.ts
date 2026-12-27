/*
 * The skin shop. `GET /api/skins` tells what the player owns and wears,
 * `POST /api/skins/purchases` buys one, `PUT /api/skins/worn` puts one on.
 * The client only names a weapon and a skin: this server decides who is
 * asking, the price, the payment, the ownership and what others get to see.
 */
import { randomBytes, randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { ALL_WEAPONS, COMMON_SKIN, SKIN_RARITIES, skinKey, skinOf, skinPrice } from '../src/game/data/skins.ts'
import { KINGDOM_ARMS } from '../src/game/data/kingdom-arms.ts'
import type { SkinAccount, SkinPurchase } from '../src/shared/types/skins.ts'
import type { createDiscordAuth } from './discord-auth.ts'
import type { GameStore } from './game-store.ts'
import { readBody } from './games-api.ts'
import { log } from './log.ts'
import { createRoyBank, type RoyConfig } from './roy.ts'
import { anonymousId, PLAYER_COOKIE, PLAYER_SECONDS } from './stats-api.ts'

interface Player {
  key: string
  /** `null` where sign-in is not configured. */
  discordId: string | null
}

export function createSkinsApi(
  store: GameStore,
  userOf: ReturnType<typeof createDiscordAuth>['userOf'],
  signInConfigured: boolean,
  roy: RoyConfig | null,
  { fetch: send = fetch } = {},
) {
  const bank = createRoyBank(send)
  // Nothing is sold without a ROY key, and past test purchases never count.
  const currency = roy ? 'roy' : 'test'
  /** Players with a purchase under way: one at a time. */
  const buying = new Set<string>()

  function playerOf(request: IncomingMessage): Player | null {
    if (signInConfigured) {
      const user = userOf(request)
      return user && { key: `discord:${user.id}`, discordId: user.id }
    }

    const id = anonymousId(request)
    return id ? { key: `anonymous:${id}`, discordId: null } : null
  }

  const ownedBy = async (key: string) => (await store.skins(key, currency)).filter((row) => row.owned).map((row) => `${row.weapon}:${row.skin}`)

  /** What a player wears and really owns: what the others are shown. */
  async function wornBy(request: IncomingMessage): Promise<Record<string, string>> {
    const player = playerOf(request)

    if (!player) return {}

    const owned = new Set(await ownedBy(player.key))
    return Object.fromEntries(Object.entries(await store.wornSkins(player.key)).filter(([weapon, skin]) => owned.has(skinKey(weapon, skin))))
  }

  async function account(request: IncomingMessage, player: Player): Promise<SkinAccount> {
    const balance = roy && (await bank.balanceOf(roy, player.discordId!).catch(() => null))
    const equipped = await wornBy(request)
    return {
      currency,
      balance,
      owned: await ownedBy(player.key),
      equipped,
    }
  }

  async function buy(roy: RoyConfig, { key, discordId }: Player, weapon: string, skin: string): Promise<SkinPurchase | null> {
    const price = skinPrice(weapon, skin)

    if (price === null) return null
    // A universal skin belongs to no weapon in particular.
    const item = skinOf(weapon, skin)!.universal ? ALL_WEAPONS : weapon
    const known = (await store.skins(key, currency)).find((row) => row.weapon === item && row.skin === skin)

    if (known?.owned) return 'owned'
    // Written down before the payment: if its answer is lost, the next try
    // sends the same one, and the bank applies it once.
    const row = { weapon: item, skin, price: known?.price ?? price, transaction: known?.transaction ?? randomUUID(), owned: false }

    if (!(await store.saveSkin(key, currency, row))) throw new Error('Store full')

    const { name } = skinOf(weapon, skin)!
    const rarity = SKIN_RARITIES[skinOf(weapon, skin)!.rarity].name
    const { result } = await bank.pay(roy, discordId!, row.price, `Pixel Siege : skin ${name} (${rarity})`, row.transaction)

    log('skin purchase', { discord: discordId, skin: `${item}:${skin}`, price: row.price, result })

    if (result === 'paid') {
      await store.saveSkin(key, currency, { ...row, owned: true })
      return 'paid'
    }

    await store.dropSkin(key, currency, item, skin)
    return result === 'insufficient' ? 'insufficient' : 'unknown-player'
  }

  /** `ALL_WEAPONS` puts a universal skin on every weapon at once. */
  async function wear({ key }: Player, weapon: string, skin: string) {
    const every = weapon === ALL_WEAPONS
    const weapons = every ? Object.keys(KINGDOM_ARMS) : [weapon]
    const found = skinOf(weapons[0]!, skin)

    if (!found || (every && !found.universal && skin !== COMMON_SKIN)) {
      return false
    }

    const common = skin === COMMON_SKIN

    if (!common && !(await ownedBy(key)).includes(skinKey(weapons[0]!, skin))) {
      return false
    }

    for (const id of weapons) await store.wearSkin(key, id, common ? null : skin)

    return true
  }

  async function answer(request: IncomingMessage, response: ServerResponse, pathname: string) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    const reply = (status: number, body?: object) => {
      response.writeHead(status, headers).end(body && JSON.stringify(body))
    }
    let player = playerOf(request)

    if (pathname === '/api/skins' && request.method === 'GET') {
      if (!player && !signInConfigured) {
        const id = randomBytes(16).toString('hex')
        headers['Set-Cookie'] = `${PLAYER_COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${PLAYER_SECONDS}`
        player = { key: `anonymous:${id}`, discordId: null }
      }

      return player ? reply(200, await account(request, player)) : reply(401)
    }

    const purchase = pathname === '/api/skins/purchases' && request.method === 'POST'
    const worn = pathname === '/api/skins/worn' && request.method === 'PUT'

    if (!purchase && !worn) return reply(404)
    if (!player) return reply(401)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers['content-type'] !== 'application/json') {
      return reply(415)
    }

    let weapon: unknown
    let skin: unknown

    try {
      ;({ weapon, skin } = JSON.parse((await readBody(request)) ?? '') ?? {})
    } catch {
      return reply(400)
    }

    if (typeof weapon !== 'string' || typeof skin !== 'string') {
      return reply(400)
    }
    if (worn) return reply((await wear(player, weapon, skin)) ? 204 : 403)
    if (!roy) return reply(403)
    if (buying.has(player.key)) return reply(409)

    buying.add(player.key)

    try {
      const result = await buy(roy, player, weapon, skin)
      return result ? reply(200, { result }) : reply(400)
    } finally {
      buying.delete(player.key)
    }
  }

  /** @returns False when the request is not about skins. */
  const handle = (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost')

    if (pathname !== '/api/skins' && !pathname.startsWith('/api/skins/')) {
      return false
    }

    answer(request, response, pathname).catch((error: unknown) => {
      console.error('Skin shop request failed', error)
      response.writeHead(502).end()
    })
    return true
  }

  return { handle, wornBy }
}
