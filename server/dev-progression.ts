/*
 * Gifts for the development server only, never mounted by the production
 * root: the owner gives himself XP, a level or ROY to see the screens of the
 * progression without playing for hours. The ROY comes from the development
 * bank alone, and each gift is said in the log: a gift is never silent.
 */
import type { IncomingMessage, ServerResponse } from "node:http"
import { cumulativeXp, PRESTIGE_LEVELS } from "@/game/data/progression"
import type { Bank } from "./bank.ts"
import type { CountersStore, ProfileStore, RoyStore } from "./game-store.ts"
import { log } from "./log.ts"
import type { Profile, createProfileApi } from "./profile-api.ts"
import { bodyIn, createBurst, playerOf, replyWith, utcDay, type Player, type UserOf } from "./route-scaffold.ts"
import { standingOf } from "./standing.ts"

/** The address of the real bank: nothing is ever given from it. */
const REAL_BANK = "https://roy.leroyaume.fun"
/** Calls one player may make within the window, as the other APIs. */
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
  store: RoyStore & ProfileStore & CountersStore,
  userOf: UserOf,
  signInConfigured: boolean,
  bank: Bank,
  profile: Pick<ReturnType<typeof createProfileApi>, "changeLedger">,
  { now = Date.now }: { now?: () => number } = {},
) => {
  const tooMany = createBurst(BURST, now)

  /** Gives ROY from the development bank, paid like a wave reward and counted in the cap of the day like any gain. */
  const giveRoy = async (player: Player, amount: number): Promise<{ balance: number | null } | null> => {
    const paid = await bank.payout(player.discordId!, amount, REASON)

    if (!paid.ok) return null

    // Under the id the ROY API knows the member by, as the rewards count.
    await store.royEarn(utcDay(now()), player.discordId!, amount)
    return { balance: paid.balance }
  }

  const answer = async (request: IncomingMessage, response: ServerResponse, pathname: string) => {
    const reply = replyWith(response)
    const player = playerOf(request, userOf, signInConfigured)

    if (request.method !== "POST") return reply(405)
    if (!player) return reply(401)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers["content-type"] !== "application/json") return reply(415)
    if (tooMany(player.key)) return reply(429)

    const body = await bodyIn(request)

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
    if (!bank.selling) return reply(503, { error: "no-roy" })
    if (bank.url === REAL_BANK) return reply(403, { error: "not-dev" })
    if (!player.discordId) return reply(401)

    // A gift is a gain like any other: it comes under the cap of the level, prestige included.
    const standing = await standingOf(store, player.key)
    const cap = bank.capOf(standing)
    const earned = await store.royEarned(utcDay(now()), player.discordId)

    if (earned + amount > cap) return reply(409, { error: "over-cap", cap, earned })

    const paid = await giveRoy(player, amount)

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
