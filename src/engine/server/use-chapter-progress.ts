const KEY = "pixel-siege:chapter-1"
/** How far the chapter was taken, solo and online alike. */
export interface ChapterProgress {
  bestWave: number
  completed: boolean
}

/** Stored as text so that the snapshot stays stable between renders. */
const read = () => {
  try {
    return window.localStorage.getItem(KEY) ?? "{}"
  } catch {
    // Storage can be refused by the browser: no progress kept then.
    return "{}"
  }
}

export const parseChapterProgress = (text: string): ChapterProgress => {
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
export const saveChapterProgress = (wave: number, completed = false) => {
  const before = parseChapterProgress(read())

  if (wave <= before.bestWave && (before.completed || !completed)) return

  const next: ChapterProgress = { bestWave: Math.max(wave, before.bestWave), completed: before.completed || completed }

  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {}
}

/** Forgets how far the chapter was taken: this browser's progression is erased. */
export const forgetChapterProgress = () => {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    // Storage refused: nothing was kept anyway.
  }
}
