/*
 * `GET /api/stats/:chapter` tells how far the players got,
 * `POST /api/stats/:chapter` records how far this one did. A player is their
 * Discord account, or a random cookie where sign-in is not configured.
 */
import type { IncomingMessage, ServerResponse } from "node:http"
import { WAVES } from "@/game/data/waves"
import { CHAPTERS, type ProgressReport } from "@/shared/types/stats"
import type { CountersStore } from "./game-store.ts"
import { log } from "./log.ts"
import { bodyIn, createBurst, freshPlayer, playerOf, replyWith, type UserOf } from "./route-scaffold.ts"

const ROUTE = /^\/api\/stats\/([a-z-]+)$/
/** Progress reports one player may send within the window. */
const REPORT_BURST = 30

/** @returns The report in `body`, if it can be true. */
const reportIn = (body: Record<string, unknown> | null): ProgressReport | null => {
  if (!body) return null

  const { wave, completed } = body

  if (typeof wave !== "number" || !Number.isInteger(wave) || wave < 1 || wave > WAVES.total) return null
  if (typeof completed !== "boolean") return null
  // Only the last wave ends the chapter.
  return {
    wave,
    completed: completed && wave === WAVES.total,
  }
}

export const createStatsApi = (store: CountersStore, userOf: UserOf, signInConfigured: boolean, { now = Date.now } = {}) => {
  /*
   * ponytail: the wave is what the client says. A server that cannot be lied to
   * would have to run the game itself.
   */
  /** Reports of each player within the window: each one writes to the store. */
  const tooMany = createBurst(REPORT_BURST, now)

  const answer = async (request: IncomingMessage, response: ServerResponse, chapter: string) => {
    const headers: Record<string, string> = {}
    const reply = replyWith(response, headers)

    if (!(CHAPTERS as readonly string[]).includes(chapter)) return reply(404)
    if (request.method === "GET") {
      return reply(200, await store.chapterStats(chapter))
    }
    if (request.method !== "POST") return reply(405)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers["content-type"] !== "application/json") {
      return reply(415)
    }

    const report = reportIn(await bodyIn(request))

    if (!report) return reply(400)

    let player = playerOf(request, userOf, signInConfigured)

    if (!player && !signInConfigured) player = freshPlayer(headers)
    if (!player) return reply(401)
    if (tooMany(player.key)) return reply(429)

    await store.recordProgress(chapter, player.key, report.wave, report.completed)
    log("stats written", { chapter, player: player.key, wave: report.wave, completed: report.completed })
    reply(200, await store.chapterStats(chapter))
  }

  /** @returns False when the request is not about statistics. */
  return (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost")
    const route = ROUTE.exec(pathname)

    if (!route) return false

    answer(request, response, route[1]!).catch((error: unknown) => {
      console.error("Statistics request failed", error)
      response.writeHead(500).end()
    })
    return true
  }
}
