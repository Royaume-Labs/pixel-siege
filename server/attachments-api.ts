/*
 * The attachments of the weapons that ROY buys: `POST /api/shop/attachments`
 * buys one, paid as the rest of the shop through the bank, and writes it as
 * the player's once the bank said `paid`. What a level opens is never sold
 * here: the profile reads it off the catalogue.
 */
import type { IncomingMessage, ServerResponse } from "node:http"
import type { PaymentResult } from "@/shared/types/wallet"
import { attachmentOf, type AttachmentDefinition } from "@/game/weapons/attachments"
import type { Bank } from "./bank.ts"
import type { ProfileStore } from "./game-store.ts"
import { log } from "./log.ts"
import { bodyIn, createBurst, playerOf, replyWith, type Player, type PlayerQueue, type UserOf } from "./route-scaffold.ts"

/** Calls one player may make within the window, as the other APIs. */
const BURST = 20

/** The attachment sold for ROY that `id` names; `undefined` for any other, or for one a level opens. */
export const soldAttachment = (id: unknown): AttachmentDefinition | undefined => {
  const attachment = typeof id === "string" ? attachmentOf(id) : undefined
  return attachment && "price" in attachment.unlock ? attachment : undefined
}

export const createAttachmentsApi = (
  store: ProfileStore,
  userOf: UserOf,
  signInConfigured: boolean,
  bank: Bank,
  {
    queue,
    now = Date.now,
  }: {
    /** The calls of this player, one at a time, shared with the other APIs. */
    queue: PlayerQueue
    now?: () => number
  },
) => {
  const alone = queue
  const tooMany = createBurst(BURST, now)
  const ownedBy = async (key: string) => (await store.attachments(key, bank.currency)).filter((row) => row.owned).map(({ attachment }) => attachment)

  const buy = async (
    player: Player,
    attachment: AttachmentDefinition,
  ): Promise<{
    result: PaymentResult
    balance: number | null
    owned: string[]
  }> => {
    const price = (attachment.unlock as { price: number }).price
    const paid = await bank.pay(player, `attachment:${attachment.id}`, price, `Pixel Siege : accessoire ${attachment.name}`)

    if (paid.result !== "paid") return {
      result: paid.result,
      balance: paid.balance,
      owned: [],
    }

    await store.ownAttachment(player.key, bank.currency, { attachment: attachment.id, price, transaction: paid.transaction, owned: true })
    await bank.forgetOrder(player)
    log("attachment bought", { discord: player.discordId, attachment: attachment.id, price })
    return {
      result: paid.result,
      balance: paid.balance,
      owned: await ownedBy(player.key),
    }
  }

  /** The attachment sent, `undefined` when it is not one for sale. */
  const soldIn = async (request: IncomingMessage) => soldAttachment((await bodyIn(request))?.attachment)

  const answer = async (request: IncomingMessage, response: ServerResponse) => {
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
    if (!bank.selling) return reply(503, { error: "no-roy" })
    if (!player.discordId) return reply(401)

    const member = { key: player.key, discordId: player.discordId }

    if (!bank.enter(member)) return reply(409, { error: "under-way" })

    try {
      // Asked alone: one already bought while this call waited is not paid again.
      const outcome = await alone(player.key, async () => ((await ownedBy(player.key)).includes(attachment.id) ? null : buy(member, attachment)))

      if (outcome === null) return reply(409, { error: "owned" })
      if (outcome.result === "insufficient") return reply(402, { error: "insufficient" })
      if (outcome.result === "unknown-player") return reply(404, { error: "unknown-player" })

      return reply(200, outcome)
    } finally {
      bank.leave(member)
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
