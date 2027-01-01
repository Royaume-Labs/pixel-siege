/* The statistics of the chapter, in the words of the page and of the end of a run. */
import { playersAtWave, shareOfPlayers, type ChapterStats } from "@/shared/types/stats"
import { formatNumber } from "@/engine/server/format"

/** `12 %`, with the space French asks for. */
export const formatShare = (stats: ChapterStats, count: number) => `${formatNumber(shareOfPlayers(stats, count))}\u00a0%`

/** Where the player stands, once they reached `wave` or finished the chapter. */
export const standingLine = (stats: ChapterStats, wave: number, completed = false) => {
  const count = completed ? stats.completed : playersAtWave(stats, wave)
  const done = completed ? "terminé ce chapitre" : "atteint cette vague"

  if (count <= 1 && stats.players > 1) {
    return `Vous êtes le seul joueur à avoir ${done}`
  }

  return `Vous faites partie des ${formatShare(stats, count)} de joueurs à avoir ${done}`
}
