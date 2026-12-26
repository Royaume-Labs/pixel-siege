import { useSyncExternalStore } from 'react'

const KEY = 'pixel-siege:chapter-1'
const listeners = new Set<() => void>()

/** How far the chapter was taken, solo and online alike. */
export interface ChapterProgress {
  bestWave: number
  completed: boolean
}

/** Stored as text so that the snapshot stays stable between renders. */
function read() {
  try {
    return window.localStorage.getItem(KEY) ?? '{}'
  } catch {
    // Storage can be refused by the browser: no progress kept then.
    return '{}'
  }
}

export function parseChapterProgress(text: string): ChapterProgress {
  try {
    const saved = (JSON.parse(text) ?? {}) as Partial<ChapterProgress>
    return {
      bestWave: Number.isFinite(saved.bestWave) ? saved.bestWave! : 0,
      completed: saved.completed === true,
    }
  } catch {
    return { bestWave: 0, completed: false }
  }
}

/** Progress only ever goes forward: one victory keeps the chapter finished. */
export function saveChapterProgress(wave: number, completed = false) {
  const before = parseChapterProgress(read())
  if (wave <= before.bestWave && (before.completed || !completed)) return
  const next: ChapterProgress = {
    bestWave: Math.max(wave, before.bestWave),
    completed: before.completed || completed,
  }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    return
  }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useChapterProgress() {
  return parseChapterProgress(useSyncExternalStore(subscribe, read))
}
