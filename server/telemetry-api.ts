/*
 * `POST /api/telemetry/kills`, `POST /api/telemetry/runs` and
 * `POST /api/telemetry/waves` record what a run was made of, alone or in a
 * squad: the zombies the player killed, the wave a run stands on as it goes,
 * and how it ended. The counters are public: the Discord bot reads them. A
 * player is their Discord account, or a random cookie where sign-in is not
 * configured.
 */
import { randomBytes } from "node:crypto"
import type { IncomingMessage, ServerResponse } from "node:http"
import { killDetailsIn } from "@/game/data/kill-details"
import { WAVES } from "@/game/data/waves"
import { ZOMBIES } from "@/game/data/zombies/index"
import { PLAY_MODES, type PlayMode } from "@/shared/types/telemetry"
import type { createDiscordAuth } from "./discord-auth.ts"
import type { GameStore } from "./game-store.ts"
import { readBody } from "./games-api.ts"
import { log } from "./log.ts"
import type { QuestReports } from "./quests-api.ts"
import { anonymousId, PLAYER_COOKIE, PLAYER_SECONDS } from "./stats-api.ts"

const KILLS_ROUTE = /^\/api\/telemetry\/kills$/
const RUNS_ROUTE = /^\/api\/telemetry\/runs$/
const WAVES_ROUTE = /^\/api\/telemetry\/waves$/
/** Reports one player may send within the window. */
const WINDOW_MS = 10_000
const REPORT_BURST = 30
/** More zombies of one kind than a wave can hold: the report cannot be true. */
const MAX_KILLED_PER_KIND = 10_000

export function createTelemetryApi(
  store: GameStore,
  userOf: ReturnType<typeof createDiscordAuth>["userOf"],
  signInConfigured: boolean,
  /** The quests of the player, told of the kills and of the end of a run; `undefined` where there are none. */
  quests?: QuestReports,
) {
  /** Reports of each player within the window: each one writes to the store. */
  const hits = new Map<string, number[]>()

  const tooMany = (player: string) => {
    const at = Date.now()
    const recent = (hits.get(player) ?? []).filter((time) => at - time < WINDOW_MS)

    if (recent.length >= REPORT_BURST) return true

    recent.push(at)
    hits.set(player, recent)
    return false
  }

  /** The zombies a wave was worth, if the report can be true. */
  function killsIn(text: string | null): Record<string, number> | null {
    try {
      const kills: unknown = JSON.parse(text ?? "")?.kills

      if (!kills || typeof kills !== "object" || Array.isArray(kills)) return null

      const counted: Record<string, number> = {}

      for (const [kind, count] of Object.entries(kills as Record<string, unknown>)) {
        if (!Object.hasOwn(ZOMBIES, kind)) continue
        if (!Number.isInteger(count) || Number(count) < 0 || Number(count) > MAX_KILLED_PER_KIND) return null

        counted[kind] = Number(count)
      }

      return counted
    } catch {
      return null
    }
  }

  /** How a run ended, if the report can be true. */
  function endingIn(text: string | null): {
    wave: number
    victory: boolean
  } | null {
    try {
      const { wave, victory } = JSON.parse(text ?? "") ?? {}

      if (!Number.isInteger(wave) || Number(wave) < 1 || Number(wave) > WAVES.total) return null
      if (typeof victory !== "boolean") return null

      return {
        wave: Number(wave),
        victory,
      }
    } catch {
      return null
    }
  }

  /** The mode of play a report says it was played in, `null` when it says none. */
  function modeIn(text: string | null): PlayMode | null {
    try {
      const { mode } = JSON.parse(text ?? "") ?? {}
      return PLAY_MODES.find((known) => known === mode) ?? null
    } catch {
      return null
    }
  }

  /** The wave a run stands on, if the report can be true. */
  function standingIn(text: string | null): number | null {
    try {
      const { wave } = JSON.parse(text ?? "") ?? {}

      return Number.isInteger(wave) && Number(wave) >= 1 && Number(wave) <= WAVES.total ? Number(wave) : null
    } catch {
      return null
    }
  }

  async function answer(request: IncomingMessage, response: ServerResponse, pathname: string) {
    const reply = (status: number, cookie?: string) => {
      response.writeHead(status, { "Cache-Control": "no-store", ...(cookie && { "Set-Cookie": cookie }) }).end()
    }

    if (request.method !== "POST") return reply(405)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers["content-type"] !== "application/json") return reply(415)

    let player: string | undefined
    let cookie: string | undefined

    if (signInConfigured) {
      const user = userOf(request)

      if (!user) return reply(401)

      player = `discord:${user.id}`
    } else {
      const anonymous = anonymousId(request)

      if (anonymous) player = `anonymous:${anonymous}`
      else {
        cookie = randomBytes(16).toString("hex")
        player = `anonymous:${cookie}`
      }
    }

    if (tooMany(player)) return reply(429)

    const body = await readBody(request)
    // Alone or in a squad: a report that says neither counts nowhere.
    const mode = modeIn(body)

    if (!mode) return reply(400)

    if (pathname === "/api/telemetry/kills") {
      const kills = killsIn(body)

      if (!kills) return reply(400)

      // What made the kills and where: the server counts them, and refuses a wave that cannot be true.
      const details = killDetailsIn((JSON.parse(body ?? "") ?? {}).details)

      if (!details) return reply(400)

      for (const [kind, count] of Object.entries(kills)) await store.recordKills(player, mode, kind, count)

      await store.recordKillDetails(new Date().toISOString().slice(0, 10), player, details)
      await quests?.kills({ key: player, discordId: player.startsWith("discord:") ? player.slice("discord:".length) : null }, details)

      log("telemetry written", { kind: "kills", player, mode, kills: Object.values(kills).reduce((sum, count) => sum + count, 0) })
    } else if (pathname === "/api/telemetry/runs") {
      const ending = endingIn(body)

      if (!ending) return reply(400)

      await store.recordRun(player, mode, ending.wave, ending.victory)
      await quests?.runEnded({ key: player, discordId: player.startsWith("discord:") ? player.slice("discord:".length) : null })
      log("telemetry written", { kind: "run", player, mode, wave: ending.wave, victory: ending.victory })
    } else {
      const wave = standingIn(body)

      if (wave === null) return reply(400)

      await store.reachWave(player, mode, wave)
      log("telemetry written", { kind: "wave", player, mode, wave })
    }

    reply(204, cookie && `${PLAYER_COOKIE}=${cookie}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${PLAYER_SECONDS}`)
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
