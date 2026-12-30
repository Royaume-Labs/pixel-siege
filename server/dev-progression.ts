/*
 * Gifts for the development server only, never mounted by `main.ts`: the
 * owner gives himself XP, a level or ROY to see the screens of the progression
 * without playing for hours. The ROY comes from the development bank alone,
 * and each gift is said in the log: a gift is never silent.
 */
import { randomUUID } from "node:crypto"
import type { IncomingMessage, ServerResponse } from "node:http"
import { cumulativeXp, PRESTIGE_LEVELS, royCap } from "@/game/data/progression"
import type { GameStore } from "./game-store.ts"
import { readBody } from "./games-api.ts"
import { log } from "./log.ts"
import type { Profile, createProfileApi } from "./profile-api.ts"
import { createBurst, objectIn, playerOf, replyWith, utcDay, type Player, type UserOf } from "./profile-player.ts"
import { createRoyBank, type RoyConfig } from "./roy.ts"
import { standingOf } from "./standing.ts"

/** The address of the real bank: nothing is ever given from it. */
const REAL_BANK = "https://roy.leroyaume.fun"
/** Calls one player may make within the window, as the other APIs. */
const WINDOW_MS = 10_000
const BURST = 30
/** What one gift of XP may move the ledger by, either way. */
const XP_MAX = 1_000_000
const ROY_MAX = 100_000
const PRESTIGE_MAX = 5
const REASON = "Pixel Siege : développement"

const GIFTS = ["/api/dev/xp", "/api/dev/level", "/api/dev/roy"]

/** A whole number between `min` and `max`, `null` for anything else. */
const whole = (value: unknown, min: number, max: number): number | null =>
  Number.isInteger(value) && Number(value) >= min && Number(value) <= max ? Number(value) : null

export const createDevProgressionApi = (
  store: GameStore,
  userOf: UserOf,
  signInConfigured: boolean,
  roy: RoyConfig | null,
  profile: Pick<ReturnType<typeof createProfileApi>, "changeLedger">,
  {
    fetch: send = fetch,
    now = Date.now,
  }: {
    fetch?: typeof fetch
    now?: () => number
  } = {},
) => {
  const bank = createRoyBank(send)
  const tooMany = createBurst(WINDOW_MS, BURST, now)

  /** The fields of the JSON object sent, `undefined` when it is not one. */
  const bodyOf = async (request: IncomingMessage) => {
    try {
      const body: unknown = JSON.parse((await readBody(request)) ?? "")

      return objectIn(body) ?? undefined
    } catch {
      return undefined
    }
  }

  /** Gives ROY from the development bank, paid like a wave reward and counted in the cap of the day like any gain. */
  const giveRoy = async (settings: RoyConfig, player: Player, amount: number): Promise<{ balance: number | null } | null> => {
    const payout = await bank.call(settings, "/bank/payouts", { transactionID: randomUUID(), discordID: player.discordId!, amount, reason: REASON })

    if (!payout.ok) return null

    const { balance } = (await payout.json()) as { balance?: number }

    // Under the id the ROY API knows the member by, as the rewards count.
    await store.royEarn(utcDay(now()), player.discordId!, amount)
    return {
      balance: balance ?? null,
    }
  }

  const answer = async (request: IncomingMessage, response: ServerResponse, pathname: string) => {
    const reply = replyWith(response)
    const player = playerOf(request, userOf, signInConfigured)

    if (request.method !== "POST") return reply(405)
    if (!player) return reply(401)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers["content-type"] !== "application/json") return reply(415)
    if (tooMany(player.key)) return reply(429)

    const body = await bodyOf(request)

    if (!body) return reply(400, { error: "bad-request" })

    if (pathname === "/api/dev/xp") {
      const xp = whole(body.xp, -XP_MAX, XP_MAX)

      if (xp === null) return reply(400, { error: "bad-request" })

      // The ledger since the last prestige, never under zero; the cap of the day is not the point.
      const given = await profile.changeLedger(player, (row) => ({ ...row, xp: Math.max(0, row.xp + xp) }))
      log("dev given", { discord: player.discordId, xp })
      return reply(200, given satisfies Profile)
    }

    if (pathname === "/api/dev/level") {
      const level = whole(body.level, 0, PRESTIGE_LEVELS)
      const prestige = whole(body.prestige ?? 0, 0, PRESTIGE_MAX)

      if (level === null || prestige === null) return reply(400, { error: "bad-request" })

      const given = await profile.changeLedger(player, (row) => ({ ...row, xp: cumulativeXp(level), prestiges: prestige }))
      log("dev given", { discord: player.discordId, level, prestige })
      return reply(200, given satisfies Profile)
    }

    const amount = whole(body.amount, 0, ROY_MAX)

    if (amount === null) return reply(400, { error: "bad-request" })
    if (!roy) return reply(503, { error: "no-roy" })
    if (roy.url === REAL_BANK) return reply(403, { error: "not-dev" })
    if (!player.discordId) return reply(401)

    // A gift is a gain like any other: it comes under the cap of the level, prestige included.
    const standing = await standingOf(store, player.key)
    const cap = Math.min(roy.dailyReward, royCap(standing.level, standing.prestige))
    const earned = await store.royEarned(utcDay(now()), player.discordId)

    if (earned + amount > cap) return reply(409, { error: "over-cap", cap, earned })

    const paid = await giveRoy(roy, player, amount)

    if (!paid) return reply(502, { error: "bank-refused" })

    log("dev given", { discord: player.discordId, roy: amount, level: standing.level, prestige: standing.prestige })
    return reply(200, { amount, balance: paid.balance, cap, earned: earned + amount })
  }

  /** @returns False when the request is not a gift of the development server. */
  const handle = (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost")

    if (!GIFTS.includes(pathname)) return false

    answer(request, response, pathname).catch((error: unknown) => {
      console.error("Development gift failed", error)
      response.writeHead(502).end()
    })
    return true
  }

  return { handle }
}
