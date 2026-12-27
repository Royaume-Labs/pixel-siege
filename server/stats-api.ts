/*
 * `GET /api/stats/:chapter` tells how far the players got,
 * `POST /api/stats/:chapter` records how far this one did. A player is their
 * Discord account, or a random cookie where sign-in is not configured.
 */
import { randomBytes } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { WAVES } from '../src/game/data/waves.ts'
import { CHAPTERS, type ProgressReport } from '../src/shared/types/stats.ts'
import type { createDiscordAuth } from './discord-auth.ts'
import type { GameStore } from './game-store.ts'
import { readBody } from './games-api.ts'
import { log } from './log.ts'

const ROUTE = /^\/api\/stats\/([a-z-]+)$/
export const PLAYER_COOKIE = 'pixel_siege_player'
export const PLAYER_SECONDS = 365 * 24 * 60 * 60
/** Progress reports one player may send within the window. */
const WINDOW_MS = 10_000
const REPORT_BURST = 30

/** @returns The report in `text`, if it can be true. */
function reportIn(text: string | null): ProgressReport | null {
  try {
    const { wave, completed } = JSON.parse(text ?? '') ?? {}

    if (!Number.isInteger(wave) || wave < 1 || wave > WAVES.total) return null
    if (typeof completed !== 'boolean') return null
    // Only the last wave ends the chapter.
    return {
      wave,
      completed: completed && wave === WAVES.total,
    }
  } catch {
    return null
  }
}

export function anonymousId(request: IncomingMessage) {
  const match = new RegExp(`(?:^|; )${PLAYER_COOKIE}=([0-9a-f]{32})`).exec(request.headers.cookie ?? '')
  return match?.[1]
}

export function createStatsApi(store: GameStore, userOf: ReturnType<typeof createDiscordAuth>['userOf'], signInConfigured: boolean) {
  /*
   * ponytail: the wave is what the client says. A server that cannot be lied to
   * would have to run the game itself.
   */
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

  async function answer(request: IncomingMessage, response: ServerResponse, chapter: string) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    const reply = (status: number, body?: object) => {
      response.writeHead(status, headers).end(body && JSON.stringify(body))
    }

    if (!(CHAPTERS as readonly string[]).includes(chapter)) return reply(404)
    if (request.method === 'GET') {
      return reply(200, await store.chapterStats(chapter))
    }
    if (request.method !== 'POST') return reply(405)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers['content-type'] !== 'application/json') {
      return reply(415)
    }

    const report = reportIn(await readBody(request))

    if (!report) return reply(400)

    let player: string | undefined

    if (signInConfigured) {
      const user = userOf(request)

      if (!user) return reply(401)

      player = `discord:${user.id}`

      if (tooMany(player)) return reply(429)
    } else {
      player = anonymousId(request)

      if (!player) {
        player = randomBytes(16).toString('hex')
        headers['Set-Cookie'] = `${PLAYER_COOKIE}=${player}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${PLAYER_SECONDS}`
      }

      if (tooMany(player)) return reply(429)
    }

    await store.recordProgress(chapter, player, report.wave, report.completed)
    log('stats written', { chapter, player, wave: report.wave, completed: report.completed })
    reply(200, await store.chapterStats(chapter))
  }

  /** @returns False when the request is not about statistics. */
  return (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost')
    const route = ROUTE.exec(pathname)

    if (!route) return false

    answer(request, response, route[1]).catch((error: unknown) => {
      console.error('Statistics request failed', error)
      response.writeHead(500).end()
    })
    return true
  }
}
