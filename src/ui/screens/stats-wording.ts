import {
  playersAtWave,
  shareOfPlayers,
  type ChapterStats,
} from '../../shared/types/stats.ts'
import { formatNumber } from './hud-format.ts'

/** `12 %`, with the space French asks for. */
export const formatShare = (stats: ChapterStats, count: number) =>
  `${formatNumber(shareOfPlayers(stats, count))}\u00a0%`

/** Where the player stands, once they reached `wave` or finished the chapter. */
export function standingLine(
  stats: ChapterStats,
  wave: number,
  completed = false,
) {
  const count = completed ? stats.completed : playersAtWave(stats, wave)
  const done = completed ? 'terminé ce chapitre' : 'atteint cette vague'
  if (count <= 1 && stats.players > 1) {
    return `Vous êtes le seul joueur à avoir ${done}`
  }
  return `Vous faites partie des ${formatShare(stats, count)} de joueurs à avoir ${done}`
}
