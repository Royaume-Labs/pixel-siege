import { useEffect, useRef, useState } from "react"
import { LocalSession } from "@/game/net/local-session"
import { SESSION_ENDPOINT } from "@/game/net/protocol"
import { SocketSession } from "@/game/net/socket-session"
import type { Session, SessionMessage } from "@/game/net/session"

export interface Lobby {
  code: string
  host: boolean
  players: number
}

const solo = () => {
  const session = new LocalSession()
  void session.host()
  return session
}

const PLAYER_KEY = "pixel-siege:player-key"
const CODE_KEY = "pixel-siege:last-code"

/** Names this browser to the server, to find its seat and its games again. */
export const playerKey = () => {
  const fresh = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("")

  try {
    const stored = window.localStorage.getItem(PLAYER_KEY)

    if (stored) return stored

    window.localStorage.setItem(PLAYER_KEY, fresh)
  } catch {
    // Storage refused: a new seat each time.
  }

  return fresh
}

/** The code of the game played last, to come back to it. */
export const lastCode = () => {
  try {
    return window.localStorage.getItem(CODE_KEY) ?? ""
  } catch {
    return ""
  }
}

const rememberCode = (code: string) => {
  try {
    window.localStorage.setItem(CODE_KEY, code)
  } catch {
    // Storage refused: the code has to be typed.
  }
}

const sessionUrl = () => {
  const { protocol, host } = window.location
  return `${protocol === "https:" ? "wss" : "ws"}://${host}${SESSION_ENDPOINT}`
}

/**
 * The session runs start through: alone until the player hosts or joins one.
 */
export const useLobby = (onMessage: (message: SessionMessage) => void) => {
  const [session, setSession] = useState<Session>(solo)
  const [lobby, setLobby] = useState<Lobby | null>(null)
  const [error, setError] = useState<string | null>(null)

  const leave = () => {
    session.leave()
    setSession(solo())
    setLobby(null)
  }

  /** Messages that arrived before the screen listened to a new session. */
  const early = useRef<{
    session: Session
    messages: SessionMessage[]
    stop: () => void
  } | null>(null)

  // Subscribed on every render: the handler reads the current choices.
  useEffect(() => {
    const handle = (message: SessionMessage) => {
      if (message.type === "peer-joined" || message.type === "peer-left") {
        const change = message.type === "peer-joined" ? 1 : -1
        setLobby((current) => current && { ...current, players: current.players + change })
      }

      if (message.type === "promoted") {
        setLobby((current) => current && { ...current, host: true })
      }

      if (message.type === "closed") {
        setSession(solo())
        setLobby(null)
        setError("Connexion à la partie perdue.")
      }

      onMessage(message)
    }
    const stop = session.receive(handle)
    const waiting = early.current

    if (waiting?.session === session) {
      early.current = null
      waiting.stop()
      waiting.messages.forEach(handle)
    }

    return stop
  })

  const open = async (code?: string, isPublic = false) => {
    setError(null)
    const online = new SocketSession(sessionUrl(), playerKey())
    // Listening before connecting: the players already there are announced.
    let players = 1
    let counted = false
    const messages: SessionMessage[] = []
    // A start sent right now must not be lost: it is kept for the screen.
    const stop = online.receive((message) => {
      if (message.type === "peer-joined" && !counted) players++
      else messages.push(message)
    })

    try {
      if (code) await online.join(code)
      else await online.host(isPublic)
      // Lets the announcements that follow the welcome arrive.
      await new Promise((resolve) => setTimeout(resolve, 100))
      counted = true
      early.current = { session: online, messages, stop }
      setSession(online)
      rememberCode(online.code!)
      setLobby({ code: online.code!, host: online.isHost, players })
    } catch (cause) {
      console.error("Cannot open the session", cause)
      setError(code ? "Impossible de rejoindre : code inconnu ou partie complète." : "Impossible d'héberger une partie.")
      stop()
      return false
    }

    return true
  }

  return {
    session,
    lobby,
    error,
    dismissError: () => setError(null),
    host: (isPublic = false) => open(undefined, isPublic),
    join: (code: string) => open(code),
    leave,
  }
}
