/*
 * What every route of the API is built on: who is asking, the window their
 * calls are counted within, the body they send and the answers they write.
 * The grammar of a player — a Discord member or an anonymous cookie — is
 * written here alone, and so is the cookie that knows an anonymous player
 * again: one format of row per player, wherever the store keeps one.
 */
import { randomBytes } from "node:crypto"
import { AsyncLocalStorage } from "node:async_hooks"
import type { IncomingMessage, ServerResponse } from "node:http"
import type { createDiscordAuth } from "./discord-auth.ts"

/** The window every rate limit of the API counts within. */
export const WINDOW_MS = 10_000

/** The cookie an anonymous player is known by again, a year long. */
const PLAYER_COOKIE = "pixel_siege_player"
const PLAYER_SECONDS = 365 * 24 * 60 * 60
const DISCORD = "discord:"
const ANONYMOUS = "anonymous:"

/** Who a request is signed in as, as the Discord sign-in knows it. */
export type UserOf = ReturnType<typeof createDiscordAuth>["userOf"]

export interface Player {
  key: string
  /** `null` where sign-in is not configured. */
  discordId: string | null
}

/** The player key of a Discord member. */
export const discordKey = (id: string) => `${DISCORD}${id}`

/** The Discord id a player key carries, `null` for an anonymous player. */
export const discordIdOf = (key: string): string | null => (key.startsWith(DISCORD) ? key.slice(DISCORD.length) : null)

/** The player of a request: a Discord member, or an anonymous id where sign-in is not configured. */
export const playerOf = (request: IncomingMessage, userOf: UserOf, signInConfigured: boolean): Player | null => {
  if (signInConfigured) {
    const user = userOf(request)
    return user && { key: discordKey(user.id), discordId: user.id }
  }

  const id = new RegExp(`(?:^|; )${PLAYER_COOKIE}=([0-9a-f]{32})`).exec(request.headers.cookie ?? "")?.[1]
  return id ? { key: `${ANONYMOUS}${id}`, discordId: null } : null
}

/** A player nobody asked of before: the cookie that will know them again is written in `headers`. */
export const freshPlayer = (headers: Record<string, string>): Player => {
  const id = randomBytes(16).toString("hex")

  headers["Set-Cookie"] = `${PLAYER_COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${PLAYER_SECONDS}`
  return {
    key: `${ANONYMOUS}${id}`,
    discordId: null,
  }
}

/** The UTC day of `at`, in milliseconds: what the daily counters are keyed on. */
export const utcDay = (at: number) => new Date(at).toISOString().slice(0, 10)

/**
 * What is asked for one player alone: two requests of the same player never
 * read the same row before either wrote it. One queue serves every API of a
 * player — a call they make while their turn is being served (the quests a
 * cleared wave reports, the ledger a claim goes through) runs inside it,
 * without waiting for it: none of them ever waits for itself.
 */
export const createQueue = () => {
  const asking = new Map<string, Promise<unknown>>()
  /** The player whose turn is being served. */
  const held = new AsyncLocalStorage<string>()

  return <T>(key: string, ask: () => Promise<T>): Promise<T> => {
    if (held.getStore() === key) return ask()
    // A call that failed must not fail the next one: only its turn is kept.
    const run = (asking.get(key) ?? Promise.resolve()).then(() => held.run(key, ask))
    const turn = run.catch(() => undefined)

    asking.set(
      key,
      turn.finally(() => {
        if (asking.get(key) === turn) asking.delete(key)
      }),
    )
    return run
  }
}

/** The one queue of a player's calls, shared by every API that answers them. */
export type PlayerQueue = ReturnType<typeof createQueue>

/** True past `burst` calls within the window, for each player apart. */
export const createBurst = (burst: number, now: () => number = Date.now) => {
  const hits = new Map<string, number[]>()

  return (key: string): boolean => {
    const at = now()
    const recent = (hits.get(key) ?? []).filter((time) => at - time < WINDOW_MS)

    if (recent.length >= burst) return true

    recent.push(at)
    hits.set(key, recent)
    return false
  }
}

/** Writes the JSON `body` of an answer, or nothing. */
export const replyWith = (response: ServerResponse, headers: Record<string, string> = {}) => {
  return (status: number, body?: object) =>
    response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers }).end(body && JSON.stringify(body))
}

/** A whole run, zombies and chests included, goes well past the summaries of before. */
const MAX_BYTES = 256 * 1024

/** The text of a request's body, `null` past the cap. */
export const readBody = async (request: IncomingMessage) => {
  let text = ""

  for await (const chunk of request) {
    text += chunk

    if (text.length > MAX_BYTES) return null
  }

  return text
}

/** The fields of a JSON object sent, `null` when it is not one. */
export const objectIn = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null

/** The JSON object a request's body holds, `null` when it is not one. */
export const bodyIn = async (request: IncomingMessage): Promise<Record<string, unknown> | null> => {
  try {
    return objectIn(JSON.parse((await readBody(request)) ?? ""))
  } catch {
    return null
  }
}
