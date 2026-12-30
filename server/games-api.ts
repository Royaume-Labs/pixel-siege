/*
 * `POST /api/games` saves a new game, `GET`, `PUT` and `DELETE /api/games/:id`
 * resume, update and forget it. A save knows its player: one holds one save
 * at a time, and none reads nor forgets the save of another. A save from
 * before the server knew whose it was stays open to whoever holds its id.
 */
import { randomBytes } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import type { IncomingMessage, ServerResponse } from "node:http"
import { join } from "node:path"
import { parseSavedGame } from "@/shared/types/saved-game"
import { KILL_DETAIL_DAYS, type GameStore } from "./game-store.ts"
import { freshPlayer, playerOf, type UserOf } from "./profile-player.ts"
import { openPostgresStore } from "./postgres-store.ts"

const ROUTE = /^\/api\/games(?:\/([0-9a-f]{32}))?$/
/** A whole run, zombies and chests included, goes well past the summaries of before. */
const MAX_BYTES = 256 * 1024
const PURGE_EVERY = 60 * 60 * 1000

/** The key of this installation, drawn at its first start. */
export const storedSecret = (folder: string) => {
  const file = join(folder, "secret")
  mkdirSync(folder, { recursive: true })

  try {
    // Fails when the key is there already: it is never replaced.
    writeFileSync(file, randomBytes(32).toString("hex"), { flag: "wx", mode: 0o600 })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error
  }

  return readFileSync(file, "utf8").trim()
}

const dataDir = (env: Record<string, string | undefined>) => env.DATA_DIR ?? ".data"

/** `GAMES_SECRET`, or the key kept in the data folder. */
export const serverSecret = (env: Record<string, string | undefined> = process.env) => {
  return env.GAMES_SECRET || storedSecret(dataDir(env))
}

/**
 * The store of `DATABASE_URL`, emptied of old games every hour. `connectAttempts`
 * is left to the store unless the caller is a developer server, which gives up
 * at once.
 */
export const openConfiguredStore = async (env: Record<string, string | undefined> = process.env, connectAttempts?: number): Promise<GameStore> => {
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set: the server keeps everything in PostgreSQL (saved games, rooms, skins, ROY caps)")
  }

  // The key stays in the data folder, whatever the store: it stands for the ids of the saved games.
  const secret = serverSecret(env)
  const store = await openPostgresStore(env.DATABASE_URL, { secret, connectAttempts })
  // A year: a player who comes back must find their save, and a squad their
  // room, whatever happened to the server in between.
  const days = Number(env.GAME_TTL_DAYS) || 365
  const roomDays = Number(env.ROOM_TTL_DAYS) || 365
  const purge = async () => {
    await store.purge(days)
    await store.purgeRooms(roomDays)
    await store.purgeKillDetails(KILL_DETAIL_DAYS)
  }

  await purge()
  setInterval(() => void purge().catch((error: unknown) => console.error("Purging the store failed", error)), PURGE_EVERY).unref()
  return store
}

export const readBody = async (request: IncomingMessage) => {
  let text = ""

  for await (const chunk of request) {
    text += chunk

    if (text.length > MAX_BYTES) return null
  }

  return text
}

/** @returns The saved game in `text`, as it is stored. */
const gameIn = (text: string | null) => {
  try {
    const game = parseSavedGame(JSON.parse(text ?? ""))
    return game && JSON.stringify(game)
  } catch {
    return null
  }
}

/** Who asks: the key of a Discord member or of an anonymous cookie. A browser without one is given it in `headers`. */
export type Identify = (request: IncomingMessage, headers: Record<string, string>) => string | null

/** The player of a saved game, as the other APIs know one. */
export const gamePlayerOf =
  (userOf: UserOf, signInConfigured: boolean): Identify =>
  (request, headers) => {
    const known = playerOf(request, userOf, signInConfigured)

    // Where nobody signs in, a browser without a cookie gets one: its next save is its own.
    return known?.key ?? (signInConfigured ? null : freshPlayer(headers).key)
  }

const answer = async (store: GameStore, request: IncomingMessage, response: ServerResponse, id: string | undefined, identify?: Identify) => {
  const headers: Record<string, string> = {}
  const reply = (status: number, body?: string) => {
    response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers }).end(body)
  }
  const { method } = request
  // Left undefined when the server asks of nobody: every game is then the requester's, as before.
  const player = identify?.(request, headers) ?? null

  if (method === "GET" && id) {
    const data = await store.read(id, player)
    return data ? reply(200, data) : reply(404)
  }
  if (method === "DELETE" && id) {
    return reply((await store.remove(id, player)) ? 204 : 404)
  }
  if ((method === "POST" && !id) || (method === "PUT" && id)) {
    const data = gameIn(await readBody(request))

    if (!data) return reply(400)
    if (id) return reply((await store.update(id, data, player)) ? 204 : 404)

    const created = await store.create(data, player)

    // A full store makes room, so a save is never refused, but one player holds one: never silently replaced.
    if (created === null) return reply(409, JSON.stringify({ error: "already-held", game: await store.heldGame(player!) }))

    return reply(201, JSON.stringify({ id: created }))
  }

  reply(405)
}

/** @returns False when the request is not about saved games. */
export const handleGameRequest = (store: GameStore, request: IncomingMessage, response: ServerResponse, identify?: Identify): boolean => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost")
  const route = ROUTE.exec(pathname)

  if (!route) return false

  answer(store, request, response, route[1], identify).catch((error: unknown) => {
    console.error("Saved games request failed", error)
    response.writeHead(500).end()
  })
  return true
}
