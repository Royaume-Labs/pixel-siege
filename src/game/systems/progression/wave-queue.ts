/*
 * The zombies of a wave: how many, of what kinds, and around whom each one
 * comes up.
 */
import { composeWave } from "@/game/systems/progression/zombie-spawner"
import { WAVES } from "@/game/data/waves"
import { BOSS } from "@/game/data/boss"
import type { Player } from "@/game/entities/player/player"
import type { Draw } from "@/game/systems/progression/loot-rolls"

const playerFactor = (players: number) => 1 + (players - 1) * WAVES.countPerExtraPlayer

/** Rolled enemies of a wave; never shrinks as waves go by. */
const waveSize = (wave: number, factor: number) => {
  const size = WAVES.countBase + (Math.min(wave, WAVES.earlyWaves) - 1) * WAVES.countPerWave + Math.max(0, wave - WAVES.earlyWaves) * WAVES.lateCountPerWave
  return Math.min(WAVES.maxCount, Math.round(size * factor))
}

/** Kinds of one wave, in spawn order. */
export const waveQueue = (wave: number, countFactor: number, random: Draw, players = 1, previous?: ReadonlySet<string>) => {
  // The last wave is the king and his tiger alone.
  if (wave >= WAVES.total) return [BOSS.king, BOSS.tiger]

  const size = waveSize(wave, countFactor * playerFactor(players))
  return composeWave(wave, size, random, previous)
}

/** How many of `actors` stand: counted where they are, as a list of them would be thrown away at once. */
export const standing = (actors: readonly { alive: boolean }[]) => {
  let count = 0

  for (let i = 0; i < actors.length; i++) if (actors[i]!.alive) count++

  return count
}

/** The `n`-th of `actors` that stands, `undefined` without so many. */
export const standingAt = <T extends { alive: boolean }>(actors: readonly T[], n: number): T | undefined => {
  for (let i = 0; i < actors.length; i++) if (actors[i]!.alive && n-- === 0) return actors[i]!
}

/** Whom a zombie comes up around: the local player alone, or one at random of those standing when others play. One draw, whoever stands. */
export const aroundWhom = (player: Player, squad: readonly Player[] | undefined, random: Draw): Player => {
  if (!squad) return player

  const count = standing(squad)
  return count > 1 ? (standingAt(squad, Math.floor(random() * count)) ?? player) : player
}
