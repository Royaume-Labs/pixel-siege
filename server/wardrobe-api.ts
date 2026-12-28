/*
 * The wardrobe shop. `GET /api/wardrobe` tells what the player owns and what
 * they are given, `POST /api/wardrobe/purchases` buys one piece,
 * `POST /api/wardrobe/outfits` buys a whole outfit with its share off,
 * `POST /api/wardrobe/gifts` takes a skin given. The client only names what
 * it wants: this server decides who is asking, the price, the payment and the
 * ownership. What is worn stays in the browser, which only keeps owned or
 * free pieces on the soldier.
 */
import { randomBytes, randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { FREE_PIECES, nameOfPiece, outfitDeal, outfitByKey, outfitOf, outfitPiecePrice, piecePrice, rarityOfPiece, WARDROBE_RARITIES } from '../src/game/data/wardrobe.ts'
import type { WardrobeAccount, WardrobePurchase } from '../src/shared/types/wardrobe.ts'
import type { createDiscordAuth } from './discord-auth.ts'
import { readBody } from './games-api.ts'
import { log } from './log.ts'
import { createRoyBank, type RoyConfig } from './roy.ts'
import { anonymousId, PLAYER_COOKIE, PLAYER_SECONDS } from './stats-api.ts'
import { GIVEN } from './wardrobe-gifts.ts'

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
  /** Skins given to a player and not taken yet, each as `collection:number`. */
  wardrobeGifts(player: string, currency: string): Promise<string[]>
  /** A gift is written down; one already there stays as it is. */
  saveWardrobeGift(player: string, currency: string, gift: string): Promise<void>
  /** The gift taken: forgotten from then on. */
  dropWardrobeGift(player: string, currency: string, gift: string): Promise<void>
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
  const bank = createRoyBank(send)
  // Nothing is sold without a ROY key, and past test purchases never count.
  const currency = roy ? 'roy' : 'test'
  /** Players with a purchase under way: one at a time. */
  const buying = new Set<string>()

  // The skins the owner gives are written down at each start: one not taken yet is never lost.
  const writeGifts = async () => {
    for (const { discord, outfit } of GIVEN) await store.saveWardrobeGift(`discord:${discord}`, currency, outfit)
  }
  void writeGifts().catch((error: unknown) => console.error('Cannot write the gifts down', error))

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
      gifts: await store.wardrobeGifts(player.key, currency),
    }
  }

  /** `price` is the one this server decided, `whole` the outfit the piece is bought with, if any. */
  async function buy(roy: RoyConfig, { key, discordId }: Player, piece: string, price: number | null, whole?: string): Promise<WardrobePurchase | null> {
    // A free piece, or one that does not exist, is never sold.
    if (price === null || FREE_PIECES.has(piece)) return null

    const known = (await store.wardrobe(key, currency)).find((row) => row.piece === piece)

    if (known?.owned) return 'owned'

    // Written down before the payment: if its answer is lost, the next try
    // sends the same one, and the bank applies it once.
    const row = { piece, price: known?.price ?? price, transaction: known?.transaction ?? randomUUID(), owned: false }

    if (!(await store.saveWardrobePiece(key, currency, row))) throw new Error('Store full')

    const rarity = WARDROBE_RARITIES[rarityOfPiece(piece)!].name
    const { result } = await bank.pay(
      roy,
      discordId!,
      row.price,
      `Pixel Siege : ${nameOfPiece(piece)} (${rarity})${whole ? ` · skin ${whole}` : ''}`,
      row.transaction,
    )

    log('wardrobe purchase', { discord: discordId, piece, price: row.price, result })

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
  /**
   * The pieces still missing, each with its share off. The whole skin or
   * nothing: the balance is read first, so a skin is never left half bought.
   */
  async function buyOutfit(roy: RoyConfig, player: Player, collection: string, number: unknown): Promise<WardrobePurchase | null> {
    const outfit = outfitOf(collection, number)

    if (!outfit) return null

    const { missing, price } = outfitDeal(outfit, new Set(await ownedBy(player.key)))

    if (missing.length === 0) return 'owned'

    const balance = await bank.balanceOf(roy, player.discordId!).catch(() => null)

    if (balance !== null && balance < price) return 'insufficient'

    for (const piece of missing) {
      const result = await buy(roy, player, piece, outfitPiecePrice(piece), outfit.name)

      if (result === 'insufficient' || result === 'unknown-player') return result
    }

    return 'paid'
  }

  /** The gift taken: every piece of its skin is the player's from then on, and the gift is forgotten. */
  async function takeGift({ key, discordId }: Player, gift: string): Promise<boolean> {
    const outfit = outfitByKey(gift)

    // Only the player's own gift, still there, is taken.
    if (!outfit || !(await store.wardrobeGifts(key, currency)).includes(gift)) return false

    const owned = new Set(await ownedBy(key))

    for (const piece of Object.values(outfit.pieces)) {
      if (!piece || owned.has(piece)) continue
      if (!(await store.saveWardrobePiece(key, currency, { piece, price: 0, transaction: `gift:${gift}`, owned: true }))) throw new Error('Store full')
    }

    await store.dropWardrobeGift(key, currency, gift)
    log('wardrobe gift taken', { discord: discordId, gift })
    return true
  }

  /** The fields of the order sent, `null` when it is not a JSON object. */
  async function orderOf(request: IncomingMessage): Promise<Record<string, unknown> | null> {
    try {
      const order: unknown = JSON.parse((await readBody(request)) ?? '')

      return order && typeof order === 'object' && !Array.isArray(order) ? (order as Record<string, unknown>) : null
    } catch {
      return null
    }
  }

      if (!player && !signInConfigured) {
        const id = randomBytes(16).toString('hex')
        headers['Set-Cookie'] = `${PLAYER_COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${PLAYER_SECONDS}`
        player = { key: `anonymous:${id}`, discordId: null }
      }

      return player ? reply(200, await account(player)) : reply(401)
    }

    const whole = pathname === '/api/wardrobe/outfits'
    const given = pathname === '/api/wardrobe/gifts'

    if (request.method !== 'POST' || !(whole || given || pathname === '/api/wardrobe/purchases')) return reply(404)
    if (!player) return reply(401)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers['content-type'] !== 'application/json') return reply(415)

    const order = await orderOf(request)

    try {
      ;({ piece } = JSON.parse((await readBody(request)) ?? '') ?? {})
    } catch {
      return reply(400)
    }

    const { piece, collection, number, gift } = order
    const wellFormed = given
      ? typeof gift === 'string' && gift !== ''
      : whole
        ? typeof collection === 'string' && typeof number === 'number'
        : typeof piece === 'string' && piece !== ''

    if (!wellFormed) return reply(400)
    if (!roy) return reply(403)
    if (buying.has(player.key)) return reply(409)

    buying.add(player.key)

    try {
      if (given) return (await takeGift(player, gift as string)) ? reply(200, { result: 'claimed' }) : reply(400)

      const result = whole ? await buyOutfit(roy, player, collection as string, number) : await buy(roy, player, piece as string, piecePrice(piece as string))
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
