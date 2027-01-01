/*
 * The XP boosts of the shop. `GET /api/shop/boosts` says what the player
 * holds, which one runs and what each costs; `POST /api/shop/boosts` buys
 * one for ROY, paid as the rest of the shop; `POST /api/boosts/start` starts
 * one of the stock, one at a time, for good: nothing is refunded.
 */
import type { IncomingMessage, ServerResponse } from "node:http"
import { BOOSTS, boostOf, type BoostId } from "@/game/data/boosts"
import type { PaymentResult } from "@/shared/types/wallet"
import type { Bank } from "./bank.ts"
import type { BoostStock, ProfileStore } from "./game-store.ts"
import { log } from "./log.ts"
import { bodyIn, createBurst, freshPlayer, playerOf, replyWith, type Player, type PlayerQueue, type UserOf } from "./route-scaffold.ts"

/** Calls one player may make within the window, as the other APIs. */
const BURST = 20
const MINUTE_MS = 60_000

const prices: Readonly<Record<BoostId, number>> = { "xp-30": BOOSTS["xp-30"].price, "xp-60": BOOSTS["xp-60"].price, "xp-180": BOOSTS["xp-180"].price }

/** The boost sent, `undefined` for any other name. */
const boostIn = async (request: IncomingMessage) => {
  const { boost } = (await bodyIn(request)) ?? {}

  return typeof boost === "string" ? boostOf(boost) : undefined
}

export const createBoostsApi = (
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

  /** The boost that runs as long as its end is ahead: one that ended is forgotten. */
  const runningOf = async (key: string) => {
    const running = await store.boostRunning(key)

    if (!running) return null
    if (running.endsAt > now()) return { id: running.boost, endsAt: running.endsAt }

    await store.endBoost(key)
    return null
  }

  const stockOf = (key: string) => store.boosts(key)

  const buy = async (
    player: Player,
    boost: BoostId,
  ): Promise<{
    result: PaymentResult
    balance: number | null
    stock: BoostStock[]
  }> => {
    const paid = await bank.pay(player, `boost:${boost}`, prices[boost], `Pixel Siege : ${BOOSTS[boost].name}`)

    if (paid.result !== "paid") return {
      ...paid,
      stock: [],
    }

    await store.addBoost(player.key, boost, 1)
    await bank.forgetOrder(player)
    log("boost bought", { discord: player.discordId, boost, price: prices[boost] })
    return {
      ...paid,
      stock: await stockOf(player.key),
    }
  }

  /** Starts one of the stock; `"running"` while one runs, `"empty"` when none is held. */
  const start = (key: string, boost: BoostId) =>
    alone(key, async () => {
      if (await runningOf(key)) return "running"

      const held = (await stockOf(key)).find(({ id }) => id === boost)?.count ?? 0

      if (held < 1) return "empty"

      await store.addBoost(key, boost, -1)
      await store.startBoost(key, boost, now() + BOOSTS[boost].minutes * MINUTE_MS)
      log("boost started", { boost })
      return {
        running: await runningOf(key),
        stock: await stockOf(key),
      }
    })

  const answer = async (request: IncomingMessage, response: ServerResponse, pathname: string) => {
    const headers: Record<string, string> = {}
    const reply = replyWith(response, headers)
    let player = playerOf(request, userOf, signInConfigured)

    if (pathname === "/api/shop/boosts" && request.method === "GET") {
      if (!player && !signInConfigured) player = freshPlayer(headers)
      if (!player) return reply(401)

      return reply(200, { stock: await stockOf(player.key), running: await runningOf(player.key), prices })
    }

    const buying = pathname === "/api/shop/boosts" && request.method === "POST"
    const starting = pathname === "/api/boosts/start" && request.method === "POST"

    if (!buying && !starting) return reply(404)
    if (!player) return reply(401)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers["content-type"] !== "application/json") return reply(415)
    if (tooMany(player.key)) return reply(429)

    const boost = await boostIn(request)

    if (!boost) return reply(400, { error: "unknown-boost" })

    if (starting) {
      const outcome = await start(player.key, boost.id)

      return typeof outcome === "string" ? reply(409, { error: outcome }) : reply(200, outcome)
    }

    if (!bank.selling) return reply(503, { error: "no-roy" })
    if (!player.discordId) return reply(401)

    const member = { key: player.key, discordId: player.discordId }

    if (!bank.enter(member)) return reply(409, { error: "under-way" })

    try {
      const outcome = await buy(member, boost.id)

      if (outcome.result === "insufficient") return reply(402, { error: "insufficient" })
      if (outcome.result === "unknown-player") return reply(404, { error: "unknown-player" })

      return reply(200, { result: outcome.result, balance: outcome.balance, stock: outcome.stock })
    } finally {
      bank.leave(member)
    }
  }

  /** @returns False when the request is not about the boosts. */
  const handle = (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost")

    if (pathname !== "/api/shop/boosts" && pathname !== "/api/boosts/start") return false

    answer(request, response, pathname).catch((error: unknown) => {
      console.error("Boost request failed", error)
      response.writeHead(502).end()
    })
    return true
  }

  return { handle }
}
