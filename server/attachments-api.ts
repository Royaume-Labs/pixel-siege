/*
 * The attachments of the weapons that ROY buys: `POST /api/shop/attachments`
 * buys one, paid as the rest of the shop through the till, and writes it as
 * the player's once the bank said `paid`. What a level opens is never sold
 * here: the profile reads it off the catalogue.
 */
import type { IncomingMessage, ServerResponse } from "node:http"
import type { PaymentResult } from "@/shared/types/wallet"
import { attachmentOf, type AttachmentDefinition } from "@/game/weapons/attachments"
import type { createDiscordAuth } from "./discord-auth.ts"
import type { GameStore } from "./game-store.ts"
import { readBody } from "./games-api.ts"
import { log } from "./log.ts"
import { createBurst, createQueue, objectIn, playerOf, replyWith, type Player } from "./profile-player.ts"
import type { RoyConfig } from "./roy.ts"
import type { ShopTill } from "./shop-till.ts"

/** Calls one player may make within the window, as the other APIs. */
const WINDOW_MS = 10_000
const BURST = 20
/** Nothing is bought without the bank: what it sells is the player's in ROY. */
const CURRENCY = "roy"

/** The attachment sold for ROY that `id` names; `undefined` for any other, or for one a level opens. */
export const soldAttachment = (id: unknown): AttachmentDefinition | undefined => {
  const attachment = typeof id === "string" ? attachmentOf(id) : undefined
  return attachment && "price" in attachment.unlock ? attachment : undefined
}

export function createAttachmentsApi(
  store: GameStore,
  userOf: ReturnType<typeof createDiscordAuth>["userOf"],
  signInConfigured: boolean,
  roy: RoyConfig | null,
  {
    now = Date.now,
    till,
  }: {
    now?: () => number
    till: ShopTill
  },
) {
  const alone = createQueue()
  const tooMany = createBurst(WINDOW_MS, BURST, now)
  const ownedBy = async (key: string) => (await store.attachments(key, CURRENCY)).filter((row) => row.owned).map(({ attachment }) => attachment)

  const buy = async (settings: RoyConfig, { key, discordId }: Player, attachment: AttachmentDefinition): Promise<{
    result: PaymentResult
    balance: number | null
    owned: string[]
  }> => {
    const price = (attachment.unlock as { price: number }).price
    const paid = await till.pay(settings, { key, discordId }, `attachment:${attachment.id}`, price, `Pixel Siege : accessoire ${attachment.name}`)

    if (paid.result !== "paid") return {
      result: paid.result,
      balance: paid.balance,
      owned: [],
    }

    await store.ownAttachment(key, CURRENCY, { attachment: attachment.id, price, transaction: paid.transaction, owned: true })
    await store.shopForgetOrder(key)
    log("attachment bought", { discord: discordId, attachment: attachment.id, price })
    return {
      result: paid.result,
      balance: paid.balance,
      owned: await ownedBy(key),
    }
  }

  /** The attachment sent, `undefined` when it is not one for sale. */
  const soldIn = async (request: IncomingMessage) => {
    try {
      const { attachment } = objectIn(JSON.parse((await readBody(request)) ?? "")) ?? {}

      return soldAttachment(attachment)
    } catch {
      return undefined
    }
  }

  async function answer(request: IncomingMessage, response: ServerResponse) {
    const reply = replyWith(response)
    const player = playerOf(request, userOf, signInConfigured)

    if (request.method !== "POST") return reply(405)
    if (!player) return reply(401)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers["content-type"] !== "application/json") return reply(415)
    if (tooMany(player.key)) return reply(429)

    const attachment = await soldIn(request)

    if (!attachment) return reply(400, { error: "unknown-attachment" })
    // Bought already: nothing is paid twice for one attachment.
    if ((await ownedBy(player.key)).includes(attachment.id)) return reply(409, { error: "owned" })
    if (!roy) return reply(503, { error: "no-roy" })
    if (!player.discordId) return reply(401)

    const member = { key: player.key, discordId: player.discordId }

    if (!till.enter(member)) return reply(409, { error: "under-way" })

    try {
      // Asked alone: one already bought while this call waited is not paid again.
      const outcome = await alone(player.key, async () => ((await ownedBy(player.key)).includes(attachment.id) ? null : buy(roy, member, attachment)))

      if (outcome === null) return reply(409, { error: "owned" })
      if (outcome.result === "insufficient") return reply(402, { error: "insufficient" })
      if (outcome.result === "unknown-player") return reply(404, { error: "unknown-player" })

      return reply(200, outcome)
    } finally {
      till.leave(member)
    }
  }

  /** @returns False when the request is not about the attachments. */
  const handle = (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost")

    if (pathname !== "/api/shop/attachments") return false

    answer(request, response).catch((error: unknown) => {
      console.error("Attachment request failed", error)
      response.writeHead(502).end()
    })
    return true
  }

  return { handle }
}
