import { useEffect, useState } from "react"

const KEY_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"])

/** Whether the key is typing in a field, where a shortcut must stay out of its way. */
export const isTyping = (event: KeyboardEvent | React.KeyboardEvent) => {
  const target = event.target as HTMLElement | null
  return target !== null && (KEY_TAGS.has(target.tagName) || target.isContentEditable)
}

export const useNow = (everyMs: number) => {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), everyMs)
    return () => window.clearInterval(id)
  }, [everyMs])
  return now
}

export const useReducedMotion = () => {
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    const onChange = () => setReduced(query.matches)
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
  }, [])
  return reduced
}

export const useDocumentTitle = (title: string) => {
  useEffect(() => {
    const previous = document.title
    document.title = title
    return () => {
      document.title = previous
    }
  }, [title])
}

export interface AsyncState<T> {
  status: "loading" | "ready" | "failed"
  data: T | null
  error: unknown
  reload: () => void
}

/** Reads a promise into state: what a screen shows while a catalogue loads, and when it fails. */
export const useAsync = <T>(loader: () => Promise<T>, deps: readonly unknown[]): AsyncState<T> => {
  const [state, setState] = useState<AsyncState<T>>({
    status: "loading",
    data: null,
    error: null,
    reload: () => undefined,
  })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let alive = true
    setState((current) => ({ ...current, status: "loading", error: null }))
    loader().then(
      (data) => {
        if (alive) setState({
          status: "ready",
          data,
          error: null,
          reload: () => setAttempt((n) => n + 1),
        })
      },
      (error: unknown) => {
        if (alive) setState({
          status: "failed",
          data: null,
          error,
          reload: () => setAttempt((n) => n + 1),
        })
      },
    )
    return () => {
      alive = false
    }
  }, [...deps, attempt])
  return state
}

/** The delay of an item in a list that appears one after the other. */
export const stagger = (index: number, stepMs = 30) => ({ animationDelay: `${Math.min(index, 16) * stepMs}ms` })
