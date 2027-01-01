/* What travels on the socket, validated on both ends. */
import type { PlayerMessage } from "@/game/net/session"

export const SESSION_ENDPOINT = "/api/session"
/** Players of one session, host included. */
export const MAX_PLAYERS = 12
export const MAX_MESSAGE_BYTES = 64 * 1024
/** A whole run, sent to the server alone. */
export const MAX_CHECKPOINT_BYTES = 512 * 1024
export const MAX_CHAT_LENGTH = 200

/** Opens a connection: host a new session or join one. */
export type Hello = {
  type: "host"
  player?: string
  /** A public game is listed for all; a private one is joined by its code alone. */
  public?: boolean
} | {
  type: "join"
  code: string
  player?: string
}

export type Welcome = {
  type: "welcome"
  code: string
  id: number
  host: boolean
  underway: boolean
  checkpoint?: unknown
} | {
  type: "error"
  reason: string
}

/** The object a line of the socket says, `null` for anything else: the relay forwards text, and a text that is not a message is refused like one of another shape. */
const parseObject = (text: string): Record<string, unknown> | null => {
  try {
    const value: unknown = JSON.parse(text)
    return value !== null && typeof value === "object" ? (value as Record<string, unknown>) : null
  } catch {
    // Not JSON.
    return null
  }
}

export const parseHello = (text: string): Hello | null => {
  const value = parseObject(text)
  // What lets a player find their seat again.
  const player = typeof value?.player === "string" && /^[0-9a-f]{32}$/.test(value.player) ? value.player : undefined

  if (value?.type === "host") return {
    type: "host",
    player,
    public: value.public === true,
  }
  if (value?.type === "join" && typeof value.code === "string") {
    return { type: "join", code: value.code, player }
  }

  return null
}

/** One line, without control characters. */
const chatText = (text: string) => {
  return text
    .replace(/\p{Cc}/gu, " ")
    .trim()
    .slice(0, MAX_CHAT_LENGTH)
}

export const parsePlayerMessage = (text: string): PlayerMessage | null => {
  const value = parseObject(text)

  if (value?.type === "start-run" && typeof value.seed === "string" && typeof value.difficulty === "string") {
    const { seed, difficulty } = value
    return { type: "start-run", seed, difficulty }
  }
  if ((value?.type === "snapshot" || value?.type === "input") && "data" in value) {
    return { type: value.type, data: value.data }
  }
  if (value?.type === "checkpoint" && "data" in value) {
    return { type: "checkpoint", data: value.data }
  }
  if (value?.type === "chat" && typeof value.text === "string") {
    const text = chatText(value.text)
    return text ? { type: "chat", text } : null
  }
  if (value?.type === "signal" && "data" in value) {
    const { to, data } = value

    if (to === undefined) return { type: "signal", data }

    return typeof to === "number" ? { type: "signal", to, data } : null
  }

  return null
}
