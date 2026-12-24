import { useEffect, useState } from 'react'
import { LocalSession } from '../../game/net/local-session.ts'
import { SESSION_ENDPOINT } from '../../game/net/protocol.ts'
import { SocketSession } from '../../game/net/socket-session.ts'
import type { Session, SessionMessage } from '../../game/net/session.ts'

export interface Lobby {
  code: string
  host: boolean
  players: number
}

function solo() {
  const session = new LocalSession()
  void session.host()
  return session
}

function sessionUrl() {
  const { protocol, host } = window.location
  return `${protocol === 'https:' ? 'wss' : 'ws'}://${host}${SESSION_ENDPOINT}`
}

/**
 * The session runs start through: alone until the player hosts or joins one.
 */
export function useLobby(onMessage: (message: SessionMessage) => void) {
  const [session, setSession] = useState<Session>(solo)
  const [lobby, setLobby] = useState<Lobby | null>(null)
  const [error, setError] = useState<string | null>(null)

  function leave() {
    session.leave()
    setSession(solo())
    setLobby(null)
  }

  // Subscribed on every render: the handler reads the current choices.
  useEffect(() =>
    session.receive((message) => {
      if (message.type === 'peer-joined' || message.type === 'peer-left') {
        const change = message.type === 'peer-joined' ? 1 : -1
        setLobby(
          (current) =>
            current && { ...current, players: current.players + change },
        )
      }
      if (message.type === 'closed') {
        setSession(solo())
        setLobby(null)
        setError('Connexion à la partie perdue.')
      }
      onMessage(message)
    }),
  )

  async function open(code?: string) {
    setError(null)
    const online = new SocketSession(sessionUrl())
    // Listening before connecting: the players already there are announced.
    let players = 1
    const stop = online.receive((message) => {
      if (message.type === 'peer-joined') players++
    })
    try {
      if (code) await online.join(code)
      else await online.host()
      // Lets the announcements that follow the welcome arrive.
      await new Promise((resolve) => setTimeout(resolve, 100))
      setSession(online)
      setLobby({ code: online.code!, host: !code, players })
    } catch (cause) {
      console.error('Cannot open the session', cause)
      setError(
        code
          ? 'Impossible de rejoindre : code inconnu ou partie complète.'
          : "Impossible d'héberger une partie.",
      )
    } finally {
      stop()
    }
  }

  return {
    session,
    lobby,
    error,
    host: () => open(),
    join: (code: string) => open(code),
    leave,
  }
}
