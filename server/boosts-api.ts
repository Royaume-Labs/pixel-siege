/*
 * The XP boosts of the shop. `GET /api/shop/boosts` says what the player
 * holds, which one runs and what each costs; `POST /api/shop/boosts` buys
 * one for ROY, paid as the rest of the shop; `POST /api/boosts/start` starts
 * one of the stock, one at a time, for good: nothing is refunded.
 */
import type { IncomingMessage, ServerResponse } from "node:http"
import { BOOSTS, boostOf, type BoostId } from "@/game/data/boosts"
import type { PaymentResult } from "@/shared/types/wallet"
import type { BoostStock, GameStore } from "./game-store.ts"
import { readBody } from "./games-api.ts"
import { log } from "./log.ts"
import { createBurst, createQueue, freshPlayer, objectIn, playerOf, replyWith, type Player, type UserOf } from "./profile-player.ts"
import type { RoyConfig } from "./roy.ts"
import type { ShopTill } from "./shop-till.ts"

/** Calls one player may make within the window, as the other APIs. */
const WINDOW_MS = 10_000
const BURST = 20
const MINUTE_MS = 60_000

const prices: Readonly<Record<BoostId, number>> = { "xp-30": BOOSTS["xp-30"].price, "xp-60": BOOSTS["xp-60"].price, "xp-180": BOOSTS["xp-180"].price }

/** The boost sent, `undefined` for any other name. */
const boostIn = async (request: IncomingMessage) => {
  try {
    const { boost } = objectIn(JSON.parse((await readBody(request)) ?? "")) ?? {}

    return typeof boost === "string" ? boostOf(boost) : undefined
  } catch {
    return undefined
  }
}

export const createBoostsApi = (
  store: GameStore,
  userOf: UserOf,
  signInConfigured: boolean,
  roy: RoyConfig | null,
  {
    now = Date.now,
    till,
  }: {
    now?: () => number
    till: ShopTill
  },
) => {
  const alone = createQueue()
  const tooMany = createBurst(WINDOW_MS, BURST, now)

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
    settings: RoyConfig,
    { key, discordId }: Player,
    boost: BoostId,
  ): Promise<{ result: PaymentResult; balance: number | null; stock: BoostStock[] }> => {
    const paid = await till.pay(settings, { key, discordId }, `boost:${boost}`, prices[boost], `Pixel Siege : ${BOOSTS[boost].name}`)

    if (paid.result !== "paid") return { ...paid, stock: [] }

    await store.addBoost(key, boost, 1)
    await store.shopForgetOrder(key)
    log("boost bought", { discord: discordId, boost, price: prices[boost] })
    return {
      ...paid,
      stock: await stockOf(key),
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

    if (!roy) return reply(503, { error: "no-roy" })
    if (!player.discordId) return reply(401)

    const member = { key: player.key, discordId: player.discordId }

    if (!till.enter(member)) return reply(409, { error: "under-way" })

    try {
      const outcome = await buy(roy, member, boost.id)

      if (outcome.result === "insufficient") return reply(402, { error: "insufficient" })
      if (outcome.result === "unknown-player") return reply(404, { error: "unknown-player" })

      return reply(200, { result: outcome.result, balance: outcome.balance, stock: outcome.stock })
    } finally {
      till.leave(member)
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
