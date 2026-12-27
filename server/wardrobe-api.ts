/*
 * The wardrobe shop. `GET /api/wardrobe` tells what the player owns,
 * `POST /api/wardrobe/purchases` buys one piece. The client only names a
 * piece: this server decides who is asking, the price, the payment and the
 * ownership. What is worn stays in the browser, which only keeps owned or
 * free pieces on the soldier.
 */
import { randomBytes, randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { FREE_PIECES, nameOfPiece, piecePrice, rarityOfPiece, WARDROBE_RARITIES } from '../src/game/data/wardrobe.ts'
import type { WardrobeAccount, WardrobePurchase } from '../src/shared/types/wardrobe.ts'
import type { createDiscordAuth } from './discord-auth.ts'
import { readBody } from './games-api.ts'
import { log } from './log.ts'
import { createRoyBank, type RoyConfig } from './roy.ts'
import { anonymousId, PLAYER_COOKIE, PLAYER_SECONDS } from './stats-api.ts'

export interface WardrobeRow {
  piece: string
  price: number
  /** The payment sent to the bank, kept to be sent again if unanswered. */
  transaction: string
  owned: boolean
}

/** What the shop needs from the store, be it SQLite or PostgreSQL. */
export interface WardrobeStore {
  /** Bought and pending pieces of a player, never purged. */
  wardrobe(player: string, currency: string): Promise<WardrobeRow[]>
  /** @returns False when the store is full. */
  saveWardrobePiece(player: string, currency: string, row: WardrobeRow): Promise<boolean>
  /** Forget a payment the bank refused; a bought piece stays. */
  dropWardrobePiece(player: string, currency: string, piece: string): Promise<void>
}

interface Player {
  key: string
  /** `null` where sign-in is not configured. */
  discordId: string | null
}

export function createWardrobeApi(
  store: WardrobeStore,
  userOf: ReturnType<typeof createDiscordAuth>['userOf'],
  signInConfigured: boolean,
  roy: RoyConfig | null,
  { fetch: send = fetch } = {},
) {
  const bank = createRoyBank(send, ({ discordID, amount, reason, result }) => log('wardrobe purchase', { discord: discordID, price: amount, reason, result }))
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

  const ownedBy = async (key: string) => (await store.wardrobe(key, currency)).filter((row) => row.owned).map((row) => row.piece)

  async function account(player: Player): Promise<WardrobeAccount> {
    const balance = roy && (await bank.balanceOf(roy, player.discordId!).catch(() => null))
    return {
      currency,
      balance,
      owned: await ownedBy(player.key),
    }
  }

  async function buy(roy: RoyConfig, { key, discordId }: Player, piece: string): Promise<WardrobePurchase | null> {
    const price = piecePrice(piece)

    // A free piece, or one that does not exist, is never sold.
    if (price === null || FREE_PIECES.has(piece)) return null

    const known = (await store.wardrobe(key, currency)).find((row) => row.piece === piece)

    if (known?.owned) return 'owned'

    // Written down before the payment: if its answer is lost, the next try
    // sends the same one, and the bank applies it once.
    const row = { piece, price: known?.price ?? price, transaction: known?.transaction ?? randomUUID(), owned: false }

    if (!(await store.saveWardrobePiece(key, currency, row))) throw new Error('Store full')

    const rarity = WARDROBE_RARITIES[rarityOfPiece(piece)!].name
    const { result } = await bank.pay(roy, discordId!, row.price, `Pixel Siege : ${nameOfPiece(piece)} (${rarity})`, row.transaction)

    if (result === 'paid') {
      await store.saveWardrobePiece(key, currency, { ...row, owned: true })
      return 'paid'
    }

    await store.dropWardrobePiece(key, currency, piece)
    return result === 'insufficient' ? 'insufficient' : 'unknown-player'
  }

  async function answer(request: IncomingMessage, response: ServerResponse, pathname: string) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    const reply = (status: number, body?: object) => {
      response.writeHead(status, headers).end(body && JSON.stringify(body))
    }
    let player = playerOf(request)

    if (pathname === '/api/wardrobe' && request.method === 'GET') {
      if (!player && !signInConfigured) {
        const id = randomBytes(16).toString('hex')
        headers['Set-Cookie'] = `${PLAYER_COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${PLAYER_SECONDS}`
        player = { key: `anonymous:${id}`, discordId: null }
      }

      return player ? reply(200, await account(player)) : reply(401)
    }

    if (!(pathname === '/api/wardrobe/purchases' && request.method === 'POST')) return reply(404)
    if (!player) return reply(401)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers['content-type'] !== 'application/json') return reply(415)

    let piece: unknown

    try {
      ;({ piece } = JSON.parse((await readBody(request)) ?? '') ?? {})
    } catch {
      return reply(400)
    }

    if (typeof piece !== 'string' || piece === '') return reply(400)
    if (!roy) return reply(403)
    if (buying.has(player.key)) return reply(409)

    buying.add(player.key)

    try {
      const result = await buy(roy, player, piece)
      return result ? reply(200, { result }) : reply(400)
    } finally {
      buying.delete(player.key)
    }
  }

  /** @returns False when the request is not about the wardrobe. */
  const handle = (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost')

    if (pathname !== '/api/wardrobe' && !pathname.startsWith('/api/wardrobe/')) return false

    answer(request, response, pathname).catch((error: unknown) => {
      console.error('Wardrobe shop request failed', error)
      response.writeHead(502).end()
    })
    return true
  }

  return { handle }
}
