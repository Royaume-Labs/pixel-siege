import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { ChatSettings } from '../../shared/types/settings.ts'
import type { ChatLine } from '../hooks/use-chat.ts'

/** Milliseconds a new line stays on screen while the chat is closed. */
const FADE_AFTER = 10_000
/** Lines shown while the chat is closed. */
const CLOSED_LINES = 8

export interface ChatBoxProps {
  lines: readonly ChatLine[]
  open: boolean
  maxLength: number
  settings: Readonly<ChatSettings>
  onSend: (text: string) => void
  onClose: () => void
}

/**
 * Chat at the bottom left: fresh lines fade away, and the whole history comes
 * back with the text field. Enter sends, Escape leaves, the arrows recall what
 * was sent.
 */
export function ChatBox({
  lines,
  open,
  maxLength,
  settings,
  onSend,
  onClose,
}: ChatBoxProps) {
  const [draft, setDraft] = useState('')
  const [sent, setSent] = useState<string[]>([])
  /** Place in `sent` while recalling, `sent.length` on the draft. */
  const [recall, setRecall] = useState(0)
  const [now, setNow] = useState(Date.now)
  const history = useRef<HTMLOListElement>(null)

  const lastAt = lines.at(-1)?.at ?? 0
  useEffect(() => {
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), 500)
    // Nothing left to fade.
    const stop = window.setTimeout(
      () => window.clearInterval(timer),
      FADE_AFTER + 1000,
    )
    return () => {
      window.clearInterval(timer)
      window.clearTimeout(stop)
    }
  }, [lastAt])

  useEffect(() => {
    const list = history.current
    if (list) list.scrollTop = list.scrollHeight
  }, [lines, open])

  const shown = open
    ? lines
    : lines.filter((line) => now - line.at < FADE_AFTER).slice(-CLOSED_LINES)

  function close() {
    setDraft('')
    onClose()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // The screen behind must not read what is typed here.
    event.stopPropagation()
    if (event.key === 'Escape') close()
    else if (event.key === 'Enter') {
      const text = draft.trim()
      if (text) {
        onSend(text)
        const next = [...sent, text]
        setSent(next)
        setRecall(next.length)
      }
      close()
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      const place = Math.min(
        sent.length,
        Math.max(0, recall + (event.key === 'ArrowUp' ? -1 : 1)),
      )
      setRecall(place)
      setDraft(sent[place] ?? '')
    }
  }

  return (
    <section
      className={open ? 'chat-box chat-box--open' : 'chat-box'}
      aria-label="Tchat"
      style={
        {
          '--chat-opacity': settings.opacity / 100,
          '--chat-scale': settings.fontScale / 100,
        } as React.CSSProperties
      }
    >
      <ol ref={history} className="chat-box__lines" role="log">
        {shown.map((line) => (
          <li
            key={line.id}
            className={
              line.author
                ? 'chat-box__line'
                : 'chat-box__line chat-box__line--game'
            }
          >
            {line.author && <span>&lt;{line.author}&gt; </span>}
            {line.text}
          </li>
        ))}
      </ol>
      {open && (
        <input
          className="chat-box__input"
          aria-label="Message"
          value={draft}
          maxLength={maxLength}
          autoFocus
          autoComplete="off"
          onChange={(event) => {
            setDraft(event.target.value)
            setRecall(sent.length)
          }}
          onKeyDown={handleKeyDown}
          // A click elsewhere leaves the chat, another window keeps it.
          onBlur={() => {
            if (document.hasFocus()) close()
          }}
        />
      )}
    </section>
  )
}
