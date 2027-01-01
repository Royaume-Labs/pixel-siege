import { useSyncExternalStore } from "react"
import type { BestScore } from "@/engine/server/best-score"

const KEY = "pixel-siege:best-scores"
const listeners = new Set<() => void>()

/** Stored as text so that the snapshot stays stable between renders. */
const read = () => {
  try {
    return window.localStorage.getItem(KEY) ?? "[]"
  } catch {
    // Storage can be refused by the browser: no records then.
    return "[]"
  }
}

export const parseBestScores = (text: string): BestScore[] => {
  try {
    const list: unknown = JSON.parse(text)

    if (!Array.isArray(list)) return []

    return (list as BestScore[]).filter((entry) => typeof entry?.difficulty === "string" && Number.isFinite(entry.score))
  } catch {
    return []
  }
}

/** Keep `score` when it beats the record of its difficulty. */
export const saveBestScore = (difficulty: string, score: number) => {
  const scores = parseBestScores(read())
  const best = scores.find((entry) => entry.difficulty === difficulty)

  if (score <= (best?.score ?? 0)) return

  const next = scores.filter((entry) => entry !== best)
  next.push({ difficulty, score })

  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    return
  }

  for (const listener of listeners) listener()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Best score of each difficulty, kept in this browser. */
export const useBestScores = () => {
  return parseBestScores(useSyncExternalStore(subscribe, read))
}

/** Forgets the best scores: this browser's progression is erased. */
export const forgetBestScores = () => {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    return
  }

  for (const listener of listeners) listener()
}
