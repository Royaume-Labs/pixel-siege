import type { ChapterStats } from "@/types/statistics"
import { formatNumber } from "@/lib/format"

/** Players whose best wave is `wave` or later. */
export const playersAtWave = (stats: ChapterStats, wave: number) => stats.waves.reduce((total, [best, count]) => (best >= wave ? total + count : total), 0)

/** `count` out of the players of the chapter, in percent. Somebody is never shown as nobody: a share above zero is at least 1. */
export const shareOfPlayers = (stats: ChapterStats, count: number) => {
  if (!stats.players || !count) return 0
  return Math.max(1, Math.round((100 * count) / stats.players))
}

/** `12 %`, with the space French asks for. */
export const formatShare = (stats: ChapterStats, count: number) => `${formatNumber(shareOfPlayers(stats, count))}\u00a0%`

/** Where the player stands, once they reached `wave` or finished the chapter. */
export const standingLine = (stats: ChapterStats, wave: number, completed = false) => {
  const count = completed ? stats.completed : playersAtWave(stats, wave)
  const done = completed ? "terminé ce chapitre" : "atteint cette vague"
  if (count <= 1 && stats.players > 1) return `Vous êtes le seul joueur à avoir ${done}`
  return `Vous faites partie des ${formatShare(stats, count)} de joueurs à avoir ${done}`
}
