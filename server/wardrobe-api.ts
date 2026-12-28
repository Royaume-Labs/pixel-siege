/*
 * The wardrobe shop. `GET /api/wardrobe` tells what the player owns and what
 * they are given, `POST /api/wardrobe/purchases` buys one piece,
 * `POST /api/wardrobe/outfits` buys a whole outfit with its share off,
 * `POST /api/wardrobe/gifts` takes a skin given. The client only names what
 * it wants: this server decides who is asking, the price, the payment and the
 * ownership. What is worn stays in the browser, which only keeps owned or
 * free pieces on the soldier.
 */
import { randomBytes, randomUUID } from "node:crypto"
import type { IncomingMessage, ServerResponse } from "node:http"
import { encodeLook, FREE_PIECES, nameOfPiece, ownedLook, outfitDeal, outfitByKey, outfitOf, outfitPiecePrice, piecePrice, rarityOfPiece, WARDROBE_RARITIES } from "@/game/data/wardrobe"
import type { WardrobeAccount, WardrobePurchase } from "@/shared/types/wardrobe"
import type { createDiscordAuth } from "./discord-auth.ts"
import { readBody } from "./games-api.ts"
import { log } from "./log.ts"
import { createRoyBank, type RoyConfig } from "./roy.ts"
import { anonymousId, PLAYER_COOKIE, PLAYER_SECONDS } from "./stats-api.ts"
import { GIVEN } from "./wardrobe-gifts.ts"

export interface WardrobeRow {
  piece: string
  price: number
  /** The payment sent to the bank, kept to be sent again if unanswered. */
  transaction: string
  owned: boolean
}

/** What the shop needs from the store. */
export interface WardrobeStore {
  /** Bought and pending pieces of a player, never purged. */
  wardrobe(player: string, currency: string): Promise<WardrobeRow[]>
  /** @returns False when the store is full. */
  saveWardrobePiece(player: string, currency: string, row: WardrobeRow): Promise<boolean>
  /** Forget a payment the bank refused; a bought piece stays. */
  dropWardrobePiece(player: string, currency: string, piece: string): Promise<void>
  /** The outfit worn by a player, as the line of `encodeLook`; `null` until it is written. */
  wornLook(player: string): Promise<string | null>
  /** Keeps the line of the eight pieces worn: what the profile of the player shows. */
  wearLook(player: string, look: string): Promise<void>
  /** The portrait of a player as their browser drew it, `null` until they send one. */
  portrait(player: string): Promise<{
    portrait: string
    at: number
  } | null>
  /** Keeps the portrait of a player; one row per player. */
  savePortrait(player: string, portrait: string): Promise<void>
  /** Skins given to a player and not taken yet, each as `collection:number`. */
  wardrobeGifts(player: string, currency: string): Promise<string[]>
  /** Among those, the ones not said on the home yet. */
  wardrobeGiftsUnsaid(player: string, currency: string): Promise<string[]>
  /** A gift is written down, `taken` when the player holds what it gives already; one already there stays as it is. */
  saveWardrobeGift(player: string, currency: string, gift: string, taken?: boolean): Promise<void>
  /** The gift taken: kept as taken from then on, so that a restart never offers it again. */
  takeWardrobeGift(player: string, currency: string, gift: string): Promise<void>
  /** The gift was said on the home: it is not said again, taken or not. */
  sayWardrobeGift(player: string, currency: string, gift: string): Promise<void>
}

interface Player {
  key: string
  /** `null` where sign-in is not configured. */
  discordId: string | null
}

/** The portrait the browser sends: a PNG drawn on a 256-pixel square, as a data URL. */
const PORTRAIT = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/
/**
 * Anything bigger is not the square the game draws. The body of a request is
 * capped lower still (`readBody`): what passes here is within reach of a
 * browser that drew the soldier.
 */
const PORTRAIT_MAX = 200_000
/** What every PNG file begins with. */
const PNG_HEAD = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

/** The portrait as sent, `null` when it is not the picture the game draws, `undefined` when none came. */
function portraitIn(sent: unknown): string | null | undefined {
  if (sent === undefined) return undefined
  if (typeof sent !== "string") return null

  const drawn = PORTRAIT.exec(sent)

  if (!drawn || sent.length > PORTRAIT_MAX || !Buffer.from(drawn[1]!, "base64").subarray(0, 8).equals(PNG_HEAD)) return null

  return sent
}

export function createWardrobeApi(
  store: WardrobeStore,
  userOf: ReturnType<typeof createDiscordAuth>["userOf"],
  signInConfigured: boolean,
  roy: RoyConfig | null,
  { fetch: send = fetch } = {},
) {
  const bank = createRoyBank(send)
  // Nothing is sold without a ROY key, and past test purchases never count.
  const currency = roy ? "roy" : "test"
  /** Players with a purchase under way: one at a time. */
  const buying = new Set<string>()
  /** Wears within the window each player may say: a wear is a write, and a picture to keep. */
  const WORN_WINDOW_MS = 10_000
  const WORN_BURST = 20
  const hits = new Map<string, number[]>()

  const tooMany = (player: string) => {
    const at = Date.now()
    const recent = (hits.get(player) ?? []).filter((time) => at - time < WORN_WINDOW_MS)

    if (recent.length >= WORN_BURST) return true

    recent.push(at)
    hits.set(player, recent)
    return false
  }

  function playerOf(request: IncomingMessage): Player | null {
    if (signInConfigured) {
      const user = userOf(request)
      return user && { key: `discord:${user.id}`, discordId: user.id }
    }

    const id = anonymousId(request)
    return id ? { key: `anonymous:${id}`, discordId: null } : null
  }

  const ownedBy = async (key: string) => (await store.wardrobe(key, currency)).filter((row) => row.owned).map((row) => row.piece)

  // The skins the owner gives are written down at each start: a gift is given once, and kept, taken or not.
  const writeGifts = async () => {
    for (const { discord, outfit } of GIVEN) {
      const key = `discord:${discord}`
      const pieces = Object.values(outfitByKey(outfit)?.pieces ?? {}).filter(Boolean)

      const owned = new Set(await ownedBy(key))
      // A player who holds the outfit already took its gift, or bought it: it is not offered again.
      const taken = pieces.length > 0 && pieces.every((piece) => owned.has(piece))
      await store.saveWardrobeGift(key, currency, outfit, taken)
    }
  }
  void writeGifts().catch((error: unknown) => console.error("Cannot write the gifts down", error))

  async function account(player: Player): Promise<WardrobeAccount> {
    const balance = roy && (await bank.balanceOf(roy, player.discordId!).catch(() => null))
    return {
      currency,
      balance,
      owned: await ownedBy(player.key),
      gifts: await store.wardrobeGifts(player.key, currency),
      unsaid: await store.wardrobeGiftsUnsaid(player.key, currency),
    }
  }

  /** `price` is the one this server decided, `whole` the outfit the piece is bought with, if any. */
  async function buy(roy: RoyConfig, { key, discordId }: Player, piece: string, price: number | null, whole?: string): Promise<WardrobePurchase | null> {
    // A free piece, or one that does not exist, is never sold.
    if (price === null || FREE_PIECES.has(piece)) return null

    const known = (await store.wardrobe(key, currency)).find((row) => row.piece === piece)

    if (known?.owned) return "owned"

    // Written down before the payment: if its answer is lost, the next try
    // sends the same one, and the bank applies it once.
    const row = { piece, price: known?.price ?? price, transaction: known?.transaction ?? randomUUID(), owned: false }

    if (!(await store.saveWardrobePiece(key, currency, row))) throw new Error("Store full")

    const rarity = WARDROBE_RARITIES[rarityOfPiece(piece)!].name
    const { result } = await bank.pay(
      roy,
      discordId!,
      row.price,
      `Pixel Siege : ${nameOfPiece(piece)} (${rarity})${whole ? ` · skin ${whole}` : ""}`,
      row.transaction,
    )

    log("wardrobe purchase", { discord: discordId, piece, price: row.price, result })

    if (result === "paid") {
      await store.saveWardrobePiece(key, currency, { ...row, owned: true })
      return "paid"
    }

    await store.dropWardrobePiece(key, currency, piece)
    return result === "insufficient" ? "insufficient" : "unknown-player"
  }

  /**
   * The pieces still missing, each with its share off. The whole skin or
   * nothing: the balance is read first, so a skin is never left half bought.
   */
  async function buyOutfit(roy: RoyConfig, player: Player, collection: string, number: unknown): Promise<WardrobePurchase | null> {
    const outfit = outfitOf(collection, number)

    if (!outfit) return null

    const { missing, price } = outfitDeal(outfit, new Set(await ownedBy(player.key)))

    if (missing.length === 0) return "owned"

    const balance = await bank.balanceOf(roy, player.discordId!).catch(() => null)

    if (balance !== null && balance < price) return "insufficient"

    for (const piece of missing) {
      const result = await buy(roy, player, piece, outfitPiecePrice(piece), outfit.name)

      if (result === "insufficient" || result === "unknown-player") return result
    }

    return "paid"
  }

  /** The gift taken: every piece of its skin is the player's from then on, and the gift is kept as taken. */
  async function takeGift({ key, discordId }: Player, gift: string): Promise<boolean> {
    const outfit = outfitByKey(gift)

    // Only the player's own gift, still to take, is taken.
    if (!outfit || !(await store.wardrobeGifts(key, currency)).includes(gift)) return false

    const owned = new Set(await ownedBy(key))

    for (const piece of Object.values(outfit.pieces)) {
      if (!piece || owned.has(piece)) continue
      if (!(await store.saveWardrobePiece(key, currency, { piece, price: 0, transaction: `gift:${gift}`, owned: true }))) throw new Error("Store full")
    }

    await store.takeWardrobeGift(key, currency, gift)
    log("wardrobe gift taken", { discord: discordId, gift })
    return true
  }

  /** The fields of the order sent, `null` when it is not a JSON object. */
  async function orderOf(request: IncomingMessage): Promise<Record<string, unknown> | null> {
    try {
      const order: unknown = JSON.parse((await readBody(request)) ?? "")

      return order && typeof order === "object" && !Array.isArray(order) ? (order as Record<string, unknown>) : null
    } catch {
      return null
    }
  }

  async function answer(request: IncomingMessage, response: ServerResponse, pathname: string) {
    const headers: Record<string, string> = { "Content-Type": "application/json", "Cache-Control": "no-store" }
    const reply = (status: number, body?: object) => {
      response.writeHead(status, headers).end(body && JSON.stringify(body))
    }
    let player = playerOf(request)

    if (pathname === "/api/wardrobe" && request.method === "GET") {
      if (!player && !signInConfigured) {
        const id = randomBytes(16).toString("hex")
        headers["Set-Cookie"] = `${PLAYER_COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${PLAYER_SECONDS}`
        player = { key: `anonymous:${id}`, discordId: null }
      }

      return player ? reply(200, await account(player)) : reply(401)
    }

    const whole = pathname === "/api/wardrobe/outfits"
    const given = pathname === "/api/wardrobe/gifts"
    const said = pathname === "/api/wardrobe/gifts/seen"
    const worn = pathname === "/api/wardrobe/worn"

    if (worn && request.method === "PUT") {
      if (!player) return reply(401)
      // A JSON type cannot be sent by another site without its consent.
      if (request.headers["content-type"] !== "application/json") {
        return reply(415)
      }

      const { look, portrait } = ((await orderOf(request)) ?? {}) as {
        look?: unknown
        portrait?: unknown
      }
      const pieces =
        look && typeof look === "object" && !Array.isArray(look)
          ? Object.fromEntries(Object.entries(look).filter(([, piece]) => typeof piece === "string"))
          : null
      const picture = portraitIn(portrait)

      if (!pieces || picture === null) return reply(400)
      if (tooMany(player.key)) return reply(429)

      // The server decides what is worn as it decides what is owned: a piece the player does not own gives way to the default of its slot.
      await store.wearLook(player.key, encodeLook(ownedLook(pieces, new Set(await ownedBy(player.key)))))
      if (picture !== undefined) await store.savePortrait(player.key, picture)
      log("look worn", { discord: player.discordId, portrait: picture !== undefined })
      return reply(204)
    }

    if (request.method !== "POST" || !(whole || given || said || pathname === "/api/wardrobe/purchases")) return reply(404)
    if (!player) return reply(401)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers["content-type"] !== "application/json") return reply(415)

    // The gifts were said on the home, and put off: never said again, taken or not.
    if (said) {
      for (const gift of await store.wardrobeGiftsUnsaid(player.key, currency)) await store.sayWardrobeGift(player.key, currency, gift)

      return reply(204)
    }

    const order = await orderOf(request)

    if (!order) return reply(400)

    const { piece, collection, number, gift } = order
    const wellFormed = given
      ? typeof gift === "string" && gift !== ""
      : whole
        ? typeof collection === "string" && typeof number === "number"
        : typeof piece === "string" && piece !== ""

    if (!wellFormed) return reply(400)
    if (!roy) return reply(403)
    if (buying.has(player.key)) return reply(409)

    buying.add(player.key)

    try {
      if (given) return (await takeGift(player, gift as string)) ? reply(200, { result: "claimed" }) : reply(400)

      const result = whole ? await buyOutfit(roy, player, collection as string, number) : await buy(roy, player, piece as string, piecePrice(piece as string))
      return result ? reply(200, { result }) : reply(400)
    } finally {
      buying.delete(player.key)
    }
  }

  /** @returns False when the request is not about the wardrobe. */
  const handle = (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost")

    if (pathname !== "/api/wardrobe" && !pathname.startsWith("/api/wardrobe/")) return false

    answer(request, response, pathname).catch((error: unknown) => {
      console.error("Wardrobe shop request failed", error)
      response.writeHead(502).end()
    })
    return true
  }

  return { handle }
}
