/*
 * `POST /api/telemetry/kills`, `POST /api/telemetry/runs` and
 * `POST /api/telemetry/waves` record what a run was made of, alone or in a
 * squad: the zombies the player killed, the wave a run stands on as it goes,
 * and how it ended. The counters are public: the Discord bot reads them. A
 * player is their Discord account, or a random cookie where sign-in is not
 * configured.
 */
import type { IncomingMessage, ServerResponse } from "node:http"
import { killDetailsIn } from "@/game/data/kill-details"
import { WAVES } from "@/game/data/waves"
import { ZOMBIES } from "@/game/data/zombies/index"
import { PLAY_MODES, type PlayMode } from "@/shared/types/telemetry"
import type { CountersStore } from "./game-store.ts"
import { log } from "./log.ts"
import type { QuestReports } from "./quests-api.ts"
import { bodyIn, createBurst, freshPlayer, playerOf, utcDay, type UserOf } from "./route-scaffold.ts"

const KILLS_ROUTE = /^\/api\/telemetry\/kills$/
const RUNS_ROUTE = /^\/api\/telemetry\/runs$/
const WAVES_ROUTE = /^\/api\/telemetry\/waves$/
/** Reports one player may send within the window. */
const REPORT_BURST = 30
/** More zombies of one kind than a wave can hold: the report cannot be true. */
const MAX_KILLED_PER_KIND = 10_000

export const createTelemetryApi = (
  store: CountersStore,
  userOf: UserOf,
  signInConfigured: boolean,
  /** The quests of the player, told of the kills and of the end of a run; `undefined` where there are none. */
  quests?: QuestReports,
  { now = Date.now } = {},
) => {
  /** Reports of each player within the window: each one writes to the store. */
  const tooMany = createBurst(REPORT_BURST, now)

  /** The zombies a wave was worth, if the report can be true. */
  const killsIn = (body: Record<string, unknown> | null): Record<string, number> | null => {
    if (!body) return null

    const kills = body.kills

    if (!kills || typeof kills !== "object" || Array.isArray(kills)) return null

    const counted: Record<string, number> = {}

    for (const [kind, count] of Object.entries(kills as Record<string, unknown>)) {
      if (!Object.hasOwn(ZOMBIES, kind)) continue
      if (!Number.isInteger(count) || Number(count) < 0 || Number(count) > MAX_KILLED_PER_KIND) return null

      counted[kind] = Number(count)
    }

    return counted
  }

  /** How a run ended, if the report can be true. */
  const endingIn = (
    body: Record<string, unknown> | null,
  ): {
    wave: number
    victory: boolean
  } | null => {
    if (!body) return null

    const { wave, victory } = body

    if (typeof wave !== "number" || !Number.isInteger(wave) || wave < 1 || wave > WAVES.total) return null
    if (typeof victory !== "boolean") return null

    return { wave, victory }
  }

  /** The mode of play a report says it was played in, `null` when it says none. */
  const modeIn = (body: Record<string, unknown> | null): PlayMode | null => {
    if (!body) return null

    return PLAY_MODES.find((known) => known === body.mode) ?? null
  }

  /** The wave a run stands on, if the report can be true. */
  const standingIn = (body: Record<string, unknown> | null): number | null => {
    if (!body) return null

    const { wave } = body

    return typeof wave === "number" && Number.isInteger(wave) && wave >= 1 && wave <= WAVES.total ? wave : null
  }

  const answer = async (request: IncomingMessage, response: ServerResponse, pathname: string) => {
    const reply = (status: number, set: Record<string, string> = {}) => {
      response.writeHead(status, { "Cache-Control": "no-store", ...set }).end()
    }

    if (request.method !== "POST") return reply(405)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers["content-type"] !== "application/json") return reply(415)

    /** The cookie of a player minted by this report, told to the browser once it is accepted. */
    const set: Record<string, string> = {}
    let player = playerOf(request, userOf, signInConfigured)

    if (!player && !signInConfigured) player = freshPlayer(set)
    if (!player) return reply(401)
    if (tooMany(player.key)) return reply(429)

    const body = await bodyIn(request)
    // Alone or in a squad: a report that says neither counts nowhere.
    const mode = modeIn(body)

    if (!mode) return reply(400)

    if (pathname === "/api/telemetry/kills") {
      const kills = killsIn(body)

      if (!kills) return reply(400)

      // What made the kills and where: the server counts them, and refuses a wave that cannot be true.
      const details = killDetailsIn(body?.details)

      if (!details) return reply(400)

      for (const [kind, count] of Object.entries(kills)) await store.recordKills(player.key, mode, kind, count)

      await store.recordKillDetails(utcDay(now()), player.key, details)
      await quests?.kills(player, details)

      log("telemetry written", { kind: "kills", player: player.key, mode, kills: Object.values(kills).reduce((sum, count) => sum + count, 0) })
    } else if (pathname === "/api/telemetry/runs") {
      const ending = endingIn(body)

      if (!ending) return reply(400)

      await store.recordRun(player.key, mode, ending.wave, ending.victory)
      await quests?.runEnded(player)
      log("telemetry written", { kind: "run", player: player.key, mode, wave: ending.wave, victory: ending.victory })
    } else {
      const wave = standingIn(body)

      if (wave === null) return reply(400)

      await store.reachWave(player.key, mode, wave)
      log("telemetry written", { kind: "wave", player: player.key, mode, wave })
    }

    reply(204, set)
  }

  /** @returns False when the request is not about telemetry. */
  return (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost")

    if (!KILLS_ROUTE.test(pathname) && !RUNS_ROUTE.test(pathname) && !WAVES_ROUTE.test(pathname)) return false

    answer(request, response, pathname).catch((error: unknown) => {
      console.error("Telemetry request failed", error)
      response.writeHead(500).end()
    })
    return true
  }
}
