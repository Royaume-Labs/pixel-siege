/*
 * The wardrobe shop. `GET /api/wardrobe` tells what the player owns and what
 * they are given, `POST /api/wardrobe/purchases` buys one piece,
 * `POST /api/wardrobe/outfits` buys a whole outfit with its share off,
 * `POST /api/wardrobe/gifts` takes a skin given. The client only names what
 * it wants: this server decides who is asking, the price, the payment and the
 * ownership. What is worn stays in the browser, which only keeps owned or
 * free pieces on the soldier.
 */
import type { IncomingMessage, ServerResponse } from "node:http"
import { encodeLook, FREE_PIECES, nameOfPiece, ownedLook, outfitDeal, outfitByKey, outfitOf, outfitPiecePrice, piecePrice, rarityOfPiece, WARDROBE_RARITIES } from "@/game/data/wardrobe"
import type { WardrobeAccount, WardrobePurchase } from "@/shared/types/wardrobe"
import type { Bank } from "./bank.ts"
import type { PortraitStore, WardrobeStore } from "./game-store.ts"
import { log } from "./log.ts"
import { GIVEN } from "./wardrobe-gifts.ts"
import { bodyIn, createBurst, discordKey, freshPlayer, playerOf, replyWith, type Player, type UserOf } from "./route-scaffold.ts"

/** Wears a player may say within the window: a wear is a write, and a picture to keep. */
const WORN_BURST = 20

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
const portraitIn = (sent: unknown): string | null | undefined => {
  if (sent === undefined) return undefined
  if (typeof sent !== "string") return null

  const drawn = PORTRAIT.exec(sent)

  if (!drawn || sent.length > PORTRAIT_MAX || !Buffer.from(drawn[1]!, "base64").subarray(0, 8).equals(PNG_HEAD)) return null

  return sent
}

export const createWardrobeApi = (store: WardrobeStore & PortraitStore, userOf: UserOf, signInConfigured: boolean, bank: Bank, { now = Date.now } = {}) => {
  // Past test purchases never count.
  const currency = bank.currency
  /** Wears within the window each player may say: a wear is a write, and a picture to keep. */
  const tooMany = createBurst(WORN_BURST, now)

  const ownedBy = async (key: string) => (await store.wardrobe(key, currency)).filter((row) => row.owned).map((row) => row.piece)

  // The skins the owner gives are written down at each start: a gift is given once, and kept, taken or not.
  const writeGifts = async () => {
    for (const { discord, outfit } of GIVEN) {
      const key = discordKey(discord)
      const pieces = Object.values(outfitByKey(outfit)?.pieces ?? {}).filter(Boolean)

      const owned = new Set(await ownedBy(key))
      // A player who holds the outfit already took its gift, or bought it: it is not offered again.
      const taken = pieces.length > 0 && pieces.every((piece) => owned.has(piece))
      await store.saveWardrobeGift(key, currency, outfit, taken)
    }
  }
  void writeGifts().catch((error: unknown) => console.error("Cannot write the gifts down", error))

  const account = async (player: Player): Promise<WardrobeAccount> => {
    const balance = bank.selling ? await bank.balanceOf(player.discordId!) : null
    return {
      currency,
      balance,
      owned: await ownedBy(player.key),
      gifts: await store.wardrobeGifts(player.key, currency),
      unsaid: await store.wardrobeGiftsUnsaid(player.key, currency),
    }
  }

  /** `price` is the one this server decided, `whole` the outfit the piece is bought with, if any. */
  const buy = async (player: Player, piece: string, price: number | null, whole?: string): Promise<WardrobePurchase | null> => {
    // A free piece, or one that does not exist, is never sold.
    if (price === null || FREE_PIECES.has(piece)) return null

    const known = (await store.wardrobe(player.key, currency)).find((row) => row.piece === piece)

    if (known?.owned) return "owned"
    const rarity = WARDROBE_RARITIES[rarityOfPiece(piece)!].name

    // The pending row is the order of the purchase protocol: written down
    // before the bank is asked, sent again with its transaction if its answer
    // is lost, dropped when the bank refuses.
    const paid = await bank.settle(player, {
      price: known?.price ?? price,
      reason: `Pixel Siege : ${nameOfPiece(piece)} (${rarity})${whole ? ` · skin ${whole}` : ""}`,
      transaction: known?.transaction ?? null,
      remember: async (transaction) => {
        if (!(await store.saveWardrobePiece(player.key, currency, { piece, price: known?.price ?? price, transaction, owned: false }))) throw new Error(
          "Store full",
        )
      },
      forget: () => store.dropWardrobePiece(player.key, currency, piece),
    })

    log("wardrobe purchase", { discord: player.discordId, piece, price: known?.price ?? price, result: paid.result })

    if (paid.result === "paid") {
      await store.saveWardrobePiece(player.key, currency, { piece, price: known?.price ?? price, transaction: paid.transaction, owned: true })
      return "paid"
    }

    return paid.result === "insufficient" ? "insufficient" : "unknown-player"
  }

  /**
   * The pieces still missing, each with its share off. The whole skin or
   * nothing: the balance is read first, so a skin is never left half bought.
   */
  const buyOutfit = async (player: Player, collection: string, number: unknown): Promise<WardrobePurchase | null> => {
    const outfit = outfitOf(collection, number)

    if (!outfit) return null

    const { missing, price } = outfitDeal(outfit, new Set(await ownedBy(player.key)))

    if (missing.length === 0) return "owned"

    const balance = await bank.balanceOf(player.discordId!)

    if (balance !== null && balance < price) return "insufficient"

    for (const piece of missing) {
      const result = await buy(player, piece, outfitPiecePrice(piece), outfit.name)

      if (result === "insufficient" || result === "unknown-player") return result
    }

    return "paid"
  }

  /** The gift taken: every piece of its skin is the player's from then on, and the gift is kept as taken. */
  const takeGift = async ({ key, discordId }: Player, gift: string): Promise<boolean> => {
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

  const answer = async (request: IncomingMessage, response: ServerResponse, pathname: string) => {
    const headers: Record<string, string> = {}
    const reply = replyWith(response, headers)
    let player = playerOf(request, userOf, signInConfigured)

    if (pathname === "/api/wardrobe" && request.method === "GET") {
      if (!player && !signInConfigured) player = freshPlayer(headers)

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

      const { look, portrait } = (await bodyIn(request)) ?? {}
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

    const order = await bodyIn(request)

    if (!order) return reply(400)

    const { piece, collection, number, gift } = order
    const wellFormed = given
      ? typeof gift === "string" && gift !== ""
      : whole
        ? typeof collection === "string" && typeof number === "number"
        : typeof piece === "string" && piece !== ""

    if (!wellFormed) return reply(400)
    if (!bank.selling) return reply(403)
    if (!bank.enter(player)) return reply(409)

    try {
      if (given) return (await takeGift(player, gift as string)) ? reply(200, { result: "claimed" }) : reply(400)

      const result = whole ? await buyOutfit(player, collection as string, number) : await buy(player, piece as string, piecePrice(piece as string))
      return result ? reply(200, { result }) : reply(400)
    } finally {
      bank.leave(player)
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
