/*
 * The games as the server lists them: a game played with others belongs to
 * the server, never to the player who opened it, and the list is where each
 * finds it again, at any time.
 */
import { createHash, randomBytes } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { ListedRoom } from '../src/shared/types/room.ts'
import { MAX_PLAYERS } from '../src/game/net/protocol.ts'

export type { ListedRoom }

/** The server the sessions live in: the games, open to be joined again. */
export interface SessionRelay {
  /** Sessions currently open. */
  readonly size: number
  /** The games: who asks sees them all, and their own marked as such. */
  list(player?: string): ListedRoom[]
  /** Reserves a room nobody is in: the first player to join it hosts it. */
  reserve(): Promise<string>
}

/** What a game is to the list, whether players sit in it or it waits in the store. */
export interface KeptRoom {
  players: number
  public: boolean
  seats: Record<string, number>
  run: {
    seed: string
    difficulty: string
  } | null
  /** The run as the host last reported it. */
  checkpoint: unknown
  /** When the run started, in milliseconds; `null` while the squad waits. */
  startedAt: number | null
}

/** The wave a checkpoint is at, 0 for none. */
export const waveOf = (checkpoint: unknown) => {
  const wave = (checkpoint as { progression?: { wave?: unknown } } | null)?.progression?.wave

  return typeof wave === 'number' && Number.isInteger(wave) && wave > 0 ? wave : 0
}

/** Whether the whole squad sat in its pause menu when the host last reported the run. */
const pausedOf = (checkpoint: unknown) => (checkpoint as { paused?: unknown } | null)?.paused === true

/** A hidden code, under a name the list can still tell one game from another by. */
const HIDDEN_SALT = randomBytes(16)

const hiddenId = (code: string) => createHash('sha256').update(HIDDEN_SALT).update(code).digest('hex').slice(0, 16)

/** A game told to `player`: their own gives its code back, another's private one keeps it. */
export const listedRoom = (code: string, kept: KeptRoom, player?: string): ListedRoom => {
  const mine = player !== undefined && Object.hasOwn(kept.seats, player)
  const shown = kept.public || mine

  return {
    id: shown ? code : hiddenId(code),
    code: shown ? code : null,
    mine,
    open: kept.public,
    players: kept.players,
    max: MAX_PLAYERS,
    wave: waveOf(kept.checkpoint),
    underway: kept.run !== null || kept.checkpoint !== null,
    paused: pausedOf(kept.checkpoint),
    since: kept.startedAt,
  }
}

/**
 * Answers `GET /api/sessions` with the games, those of the browser `player`
 * marked as such.
 * @returns False when the request is not about the list.
 */
export function handleSessionList(relay: Pick<SessionRelay, 'list'>, request: IncomingMessage, response: ServerResponse): boolean {
  const url = new URL(request.url ?? '/', 'http://localhost')

  if (url.pathname !== '/api/sessions') return false
  if (request.method !== 'GET') {
    response.writeHead(405).end()
    return true
  }

  response
    .writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    .end(JSON.stringify({ rooms: relay.list(url.searchParams.get('player') ?? undefined) }))
  return true
}
