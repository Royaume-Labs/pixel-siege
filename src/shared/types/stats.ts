/* How far the players got in a chapter, as the server tells it. */

export const CHAPTERS = ['royaume'] as const

export interface ChapterStats {
  /** Players who started the chapter. */
  players: number
  completed: number
  /** Players by the best wave they reached: `[wave, players]`. */
  waves: [number, number][]
}

export interface ProgressReport {
  wave: number
  completed: boolean
}

/** Players whose best wave is `wave` or later. */
export function playersAtWave(stats: ChapterStats, wave: number) {
  return stats.waves.reduce(
    (total, [best, count]) => (best >= wave ? total + count : total),
    0,
  )
}

/**
 * `count` out of the players of the chapter, in percent. Somebody is never
 * shown as nobody: a share above zero is at least 1.
 */
export function shareOfPlayers(stats: ChapterStats, count: number) {
  if (!stats.players || !count) return 0
  return Math.max(1, Math.round((100 * count) / stats.players))
}
