/*
 * Who the profile and the shop answer to, and the two guards every writing
 * API of the progression shares: the calls of one player go one after the
 * other, and a member calling too fast is refused.
 */
import { randomBytes } from "node:crypto"
import type { IncomingMessage, ServerResponse } from "node:http"
import type { createDiscordAuth } from "./discord-auth.ts"
import { anonymousId, PLAYER_COOKIE, PLAYER_SECONDS } from "./stats-api.ts"

/** Who a request is signed in as, as the Discord sign-in knows it. */
export type UserOf = ReturnType<typeof createDiscordAuth>["userOf"]

export interface Player {
  key: string
  /** `null` where sign-in is not configured. */
  discordId: string | null
}

/** The player of a request: a Discord member, or an anonymous id where sign-in is not configured. */
export const playerOf = (request: IncomingMessage, userOf: UserOf, signInConfigured: boolean): Player | null => {
  if (signInConfigured) {
    const user = userOf(request)
    return user && { key: `discord:${user.id}`, discordId: user.id }
  }

  const id = anonymousId(request)
  return id ? { key: `anonymous:${id}`, discordId: null } : null
}

/** A player nobody asked of before: the cookie that will know them again is written in `headers`. */
export const freshPlayer = (headers: Record<string, string>): Player => {
  const id = randomBytes(16).toString("hex")

  headers["Set-Cookie"] = `${PLAYER_COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${PLAYER_SECONDS}`
  return {
    key: `anonymous:${id}`,
    discordId: null,
  }
}

/** The UTC day of `at`, in milliseconds: what the daily counters are keyed on. */
export const utcDay = (at: number) => new Date(at).toISOString().slice(0, 10)

/** What is asked for one player alone: two requests of the same player never read the same row before either wrote it. */
export const createQueue = () => {
  const asking = new Map<string, Promise<unknown>>()

  return <T>(key: string, ask: () => Promise<T>): Promise<T> => {
    // A call that failed must not fail the next one: only its turn is kept.
    const run = (asking.get(key) ?? Promise.resolve()).then(ask)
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

/** True past `burst` calls within `windowMs`, for each player apart. */
export const createBurst = (windowMs: number, burst: number, now: () => number = Date.now) => {
  const hits = new Map<string, number[]>()

  return (key: string): boolean => {
    const at = now()
    const recent = (hits.get(key) ?? []).filter((time) => at - time < windowMs)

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

/** The fields of a JSON object sent, `null` when it is not one. */
export const objectIn = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null
