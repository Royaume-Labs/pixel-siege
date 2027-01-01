/*
 * The workbench of the locker: `POST /api/shop/tunes` buys one more level of
 * a characteristic for a weapon of a class, with ROY. The client only names
 * the class, the slot and the characteristic: this server decides whether it
 * may be bought, the price, the payment, and writes the level only once the
 * bank said `paid`.
 */
import type { IncomingMessage, ServerResponse } from "node:http"
import type { PaymentResult } from "@/shared/types/wallet"
import { tunesAt } from "@/game/data/progression"
import { tunePrice } from "@/game/data/pricing"
import { TUNE_LEVELS, TUNES, tuneCap, type TuneStat } from "@/game/data/stations"
import { slotLevel, tuneableBy } from "./class-rules.ts"
import type { Bank } from "./bank.ts"
import type { ProfileStore } from "./game-store.ts"
import { log } from "./log.ts"
import { bodyIn, createBurst, playerOf, replyWith, type Player, type PlayerQueue, type UserOf } from "./route-scaffold.ts"
import type { Class, Profile } from "./profile-api.ts"

/** Calls one player may make within the window, as the other APIs. */
const BURST = 20
/** The home has no wave: a level costs what the first wave charges, the cheapest. */
const HOME_WAVE = 1
const REASON = "Pixel Siege : réglage (casier)"

/** How many levels a weapon holds at most on a characteristic: four, one less per rarity under the last. */
export const tuneLimit = (rarity: number) => Math.min(TUNE_LEVELS, tuneCap(rarity))

/** What a level costs at the home, at the price of the station. */
export const homeTunePrice = (
  stat: TuneStat,
  weapon: {
    id: string
    rarity: number
  },
) => tunePrice(stat, weapon, HOME_WAVE)

export const createTunesApi = (
  store: ProfileStore,
  userOf: UserOf,
  signInConfigured: boolean,
  bank: Bank,
  {
    profile,
    queue,
  }: {
    profile: { profileOf(player: Player): Promise<Profile> }
    /** The calls of this player, one at a time, shared with the other APIs. */
    queue: PlayerQueue
  },
) => {
  const alone = queue
  const tooMany = createBurst(BURST)

  /**
   * Buys one level. `null` for a bad body, `"locked"` for what cannot be
   * bought, `"maxed"` when the weapon holds all it can.
   */
  const buy = (player: Player, slot: number, weapon: "main" | "side", stat: TuneStat) =>
    alone(player.key, async () => {
      const read = await profile.profileOf(player)
      const held: Class | null = read.classes[slot - 1] ?? null

      if (!held || read.standing.level < (slotLevel(slot) ?? Infinity)) return "locked"
      if (!tunesAt(read.standing.level).includes(stat) || !tuneableBy(held[weapon].id).includes(stat)) return "locked"

      const { id, rarity, tunes } = held[weapon]
      const level = tunes[stat] ?? 0

      if (level >= tuneLimit(rarity)) return "maxed"

      const paid = await bank.pay(player, `tune:${slot}:${weapon}:${stat}:${level}`, homeTunePrice(stat, { id, rarity }), REASON)

      if (paid.result !== "paid") return { result: paid.result, balance: paid.balance, class: null }

      const fresh = (await profile.profileOf(player)).classes[slot - 1]

      // Written only where the level still is the one paid for: an answer lost after the write never writes twice.
      if (fresh && (fresh[weapon].tunes[stat] ?? 0) === level) {
        await store.saveClass(player.key, {
          ...fresh,
          [weapon]: {
            ...fresh[weapon],
            tunes: { ...fresh[weapon].tunes, [stat]: level + 1 },
          },
        })
      }

      await bank.forgetOrder(player)
      log("tune bought", { discord: player.discordId, slot, weapon, stat, level: level + 1, price: homeTunePrice(stat, { id, rarity }) })
      return {
        result: paid.result,
        balance: paid.balance,
        class: (await profile.profileOf(player)).classes[slot - 1] ?? null,
      }
    })

  const answer = async (request: IncomingMessage, response: ServerResponse) => {
    const reply = replyWith(response)
    const player = playerOf(request, userOf, signInConfigured)

    if (request.method !== "POST") return reply(405)
    if (!player) return reply(401)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers["content-type"] !== "application/json") return reply(415)
    if (tooMany(player.key)) return reply(429)

    const body = await bodyIn(request)
    const { slot, weapon, stat } = body ?? {}
    const level = slotLevel(slot)
    const known = typeof stat === "string" && Object.hasOwn(TUNES, stat)

    if (!body || level === null || (weapon !== "main" && weapon !== "side") || !known) return reply(400, { error: "bad-request" })
    if (!bank.selling) return reply(503, { error: "no-roy" })
    if (!player.discordId) return reply(401)

    const member = { key: player.key, discordId: player.discordId }
    if (!bank.enter(member)) return reply(409, { error: "under-way" })

    try {
      const outcome = await buy(member, Number(slot), weapon, stat as TuneStat)

      if (outcome === "locked") return reply(403, { error: "locked" })
      if (outcome === "maxed") return reply(409, { error: "maxed" })
      if (outcome.result === "insufficient") return reply(402, { error: "insufficient" })
      if (outcome.result !== "paid") return reply(404, { error: "unknown-player" })
      return reply(
        200,
        outcome as {
          result: PaymentResult
          balance: number | null
          class: Class | null
        },
      )
    } finally {
      bank.leave(member)
    }
  }

  /** @returns False when the request is not about the workbench. */
  const handle = (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost")

    if (pathname !== "/api/shop/tunes") return false

    answer(request, response).catch((error: unknown) => {
      console.error("Workbench request failed", error)
      response.writeHead(502).end()
    })
    return true
  }

  return { handle }
}
