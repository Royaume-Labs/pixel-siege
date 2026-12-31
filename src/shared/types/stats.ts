import { isCount, isList, isShape, type Check } from "@/shared/utils/shape"

/* How far the players got in a chapter, as the server tells it. */

export const CHAPTERS = ["royaume"] as const

export interface ChapterStats {
  /** Players who started the chapter. */
  players: number
  completed: number
  /** Players by the best wave they reached: `[wave, players]`. */
  waves: [number, number][]
}

/** A wave and the players whose best it is. */
const isReach: Check = (value) => Array.isArray(value) && value.length === 2 && isCount(value[0]) && isCount(value[1])

/** @returns The statistics of a chapter, or `null` when `value` is not them: a route answering anything else is as one answering nothing, and nothing is shown. */
export const parseChapterStats = (value: unknown): ChapterStats | null => {
  // A line a wave at the most: the chapter counts five hundred.
  return isShape({ players: isCount, completed: isCount, waves: isList(600, isReach) })(value) ? (value as ChapterStats) : null
}

export interface ProgressReport {
  wave: number
  completed: boolean
}

/** Players whose best wave is `wave` or later. */
export const playersAtWave = (stats: ChapterStats, wave: number) => {
  return stats.waves.reduce((total, [best, count]) => (best >= wave ? total + count : total), 0)
}

/**
 * `count` out of the players of the chapter, in percent. Somebody is never
 * shown as nobody: a share above zero is at least 1.
 */
export const shareOfPlayers = (stats: ChapterStats, count: number) => {
  if (!stats.players || !count) return 0

  return Math.max(1, Math.round((100 * count) / stats.players))
}
