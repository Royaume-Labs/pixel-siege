import { useEffect, useState } from 'react'
import { MAX_CHAT_LENGTH } from '../../game/net/protocol.ts'
import type { Session } from '../../game/net/session.ts'

/** Lines kept in the history. */
const HISTORY = 100

export interface ChatLine {
  id: number
  /** `null` for a line of the game itself. */
  author: string | null
  text: string
  /** `Date.now()` when it came. */
  at: number
}

/** Players are numbered in the order they joined, the host first. */
export function playerName(id: number) {
  return `Joueur ${id + 1}`
}

/** The chat of a session; `session` is `null` alone. */
export function useChat(session: Session | null) {
  const [chat, setChat] = useState<{
    session: Session | null
    lines: ChatLine[]
  }>({
    session,
    lines: [],
  })
  // Another session starts with an empty history.
  if (chat.session !== session)
    setChat({
      session,
      lines: [],
    })

  useEffect(() => {
    if (!session) return undefined

    function add(author: string | null, text: string) {
      setChat((current) => {
        const id = (current.lines.at(-1)?.id ?? 0) + 1
        const line = { id, author, text, at: Date.now() }
        return {
          session,
          lines: [...current.lines, line].slice(-HISTORY),
        }
      })
    }
    return session.receive((message) => {
      if (message.type === 'chat') add(playerName(message.from), message.text)
      else if (message.type === 'peer-joined') {
        add(null, `${playerName(message.id)} est dans la partie`)
      } else if (message.type === 'peer-left') {
        add(null, `${playerName(message.id)} a quitté la partie`)
      }
    })
  }, [session])

  return {
    lines: chat.lines,
    maxLength: MAX_CHAT_LENGTH,
    send(text: string) {
      if (text.trim()) session?.send({ type: 'chat', text })
    },
  }
}
