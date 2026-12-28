/*
 * `POST /api/games` saves a new game, `GET`, `PUT` and `DELETE /api/games/:id`
 * resume, update and forget it.
 */
import { randomBytes } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import type { IncomingMessage, ServerResponse } from "node:http"
import { join } from "node:path"
import { parseSavedGame } from "@/shared/types/saved-game"
import { KILL_DETAIL_DAYS, type GameStore } from "./game-store.ts"
import { openPostgresStore } from "./postgres-store.ts"

const ROUTE = /^\/api\/games(?:\/([0-9a-f]{32}))?$/
/** A whole run, zombies and chests included, goes well past the summaries of before. */
const MAX_BYTES = 256 * 1024
const PURGE_EVERY = 60 * 60 * 1000

/** The key of this installation, drawn at its first start. */
export function storedSecret(folder: string) {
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
export function serverSecret(env: Record<string, string | undefined> = process.env) {
  return env.GAMES_SECRET || storedSecret(dataDir(env))
}

/**
 * The store of `DATABASE_URL`, emptied of old games every hour. `connectAttempts`
 * is left to the store unless the caller is a developer server, which gives up
 * at once.
 */
export async function openConfiguredStore(env: Record<string, string | undefined> = process.env, connectAttempts?: number): Promise<GameStore> {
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

export async function readBody(request: IncomingMessage) {
  let text = ""

  for await (const chunk of request) {
    text += chunk

    if (text.length > MAX_BYTES) return null
  }

  return text
}

/** @returns The saved game in `text`, as it is stored. */
function gameIn(text: string | null) {
  try {
    const game = parseSavedGame(JSON.parse(text ?? ""))
    return game && JSON.stringify(game)
  } catch {
    return null
  }
}

async function answer(store: GameStore, request: IncomingMessage, response: ServerResponse, id: string | undefined) {
  const reply = (status: number, body?: string) => {
    response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end(body)
  }
  const { method } = request

  if (method === "GET" && id) {
    const data = await store.read(id)
    return data ? reply(200, data) : reply(404)
  }
  if (method === "DELETE" && id) {
    await store.remove(id)
    return reply(204)
  }
  if ((method === "POST" && !id) || (method === "PUT" && id)) {
    const data = gameIn(await readBody(request))

    if (!data) return reply(400)
    if (id) return reply((await store.update(id, data)) ? 204 : 404)

    // A full store makes room, so a save is never refused.
    return reply(201, JSON.stringify({ id: await store.create(data) }))
  }

  reply(405)
}

/** @returns False when the request is not about saved games. */
export function handleGameRequest(store: GameStore, request: IncomingMessage, response: ServerResponse): boolean {
  const { pathname } = new URL(request.url ?? "/", "http://localhost")
  const route = ROUTE.exec(pathname)

  if (!route) return false

  answer(store, request, response, route[1]).catch((error: unknown) => {
    console.error("Saved games request failed", error)
    response.writeHead(500).end()
  })
  return true
}
