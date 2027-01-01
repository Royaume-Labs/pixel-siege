/*
 * The rules of the quests on the server, as booleans and numbers: what a
 * player may be offered, what a kill feeds, when a wave is won under a
 * constraint. `quests-api.ts` counts on them; nothing here is asked to the
 * browser.
 */

import { difficultiesAt, tunesAt, weaponsAt } from "@/game/data/progression"
import { FAMILIES, WEAPON_FAMILY } from "@/game/data/quests/bank"
import type { Quest } from "@/game/data/quests/quests"
import { WAVE_SHARE } from "@/game/data/quests/wording"
import { TUNE_LEVELS, tuneCap, type Tunes, type TuneStat } from "@/game/data/stations"
import { WAVES } from "@/game/data/waves"
import type { KillDetail } from "@/shared/types/telemetry"
import type { QuestTally } from "./game-store.ts"
import { tuneableBy } from "./class-rules.ts"

/** How long a series of quests lives, from its draw. */
export const SERIES_MS = 24 * 60 * 60 * 1000
/** A wave of fewer kills proves no share: it counts for none of its quests of waves. */
export const MIN_WAVE_KILLS = 20
/** More kills than the greatest horde of a squad: the report cannot be true. */
export const MAX_WAVE_KILLS = Math.round(WAVES.maxCount * 1.6)
/** A kind is met once the player killed that many of it: a quest never asks for a zombie seen once. */
export const MET_KILLS = 100
/** The level of workbench a weapon is "tuned twice" at, for a quest of waves. */
export const TUNED_TWICE = 2

/** What a player holds, as the draw needs to know it. */
export interface Holder {
  level: number
  /** Kills of every time, by kind of zombie. */
  killed: Record<string, number>
  classes: readonly {
    main: WeaponHeld
    side: WeaponHeld
  }[]
}

export interface WeaponHeld {
  id: string
  rarity: number
  tunes: Tunes
}

/** The weapons of the classes of a player. */
export const weaponsOf = ({ classes }: Pick<Holder, "classes">): readonly WeaponHeld[] => classes.flatMap(({ main, side }) => [main, side])

/** The greatest level of a characteristic held by a weapon of the player, by weapon id. */
export const tunedAt = (holder: Pick<Holder, "classes">, stat: TuneStat): Record<string, number> =>
  Object.fromEntries(weaponsOf(holder).map(({ id, tunes }) => [id, tunes[stat] ?? 0]))

/** Whether a quest may be drawn to a player: it asks only for what they hold. */
export const canOffer = (quest: Quest, holder: Holder): boolean => {
  const open = weaponsAt(holder.level)

  if (quest.difficulty && !difficultiesAt(holder.level).includes(quest.difficulty)) return false
  if (quest.zombie && (holder.killed[quest.zombie] ?? 0) < MET_KILLS) return false
  if (quest.weapon && !open.includes(quest.weapon)) return false
  if (quest.family && !FAMILIES[quest.family].some((id) => open.includes(id))) return false

  if (quest.kind === "wave-tuned") return weaponsOf(holder).some(({ tunes }) => (tunes[quest.stat!] ?? 0) >= TUNED_TWICE)

  if (quest.kind === "tune-level") {
    const { stat, level } = quest as {
      stat: TuneStat
      level: number
    }

    return (
      tunesAt(holder.level).includes(stat) &&
      weaponsOf(holder).some(
        ({ id, rarity, tunes }) => tuneableBy(id).includes(stat) && Math.min(TUNE_LEVELS, tuneCap(rarity)) >= level && (tunes[stat] ?? 0) < level,
      )
    )
  }

  return true
}

/** Whether a kill feeds a quest of kills. */
export const countsFor = (quest: Quest, detail: KillDetail): boolean => {
  if (quest.zombie && detail.kind !== quest.zombie) return false
  if (quest.zone && detail.zone !== quest.zone) return false
  if (quest.weapon ? detail.weapon !== quest.weapon : quest.family && WEAPON_FAMILY[detail.weapon] !== quest.family) return false

  return quest.kind !== "critical-kills" || detail.critical
}

/** Whether the wave of a tally was won under the constraint of a quest: a share of its kills, a difficulty. */
export const waveWon = (quest: Quest, tally: QuestTally, tuned: Record<string, number>, difficulty: string): boolean => {
  if (tally.total < MIN_WAVE_KILLS || tally.total > MAX_WAVE_KILLS || quest.difficulty !== difficulty) return false

  if (quest.kind === "wave-family") return (tally.families[quest.family!] ?? 0) >= WAVE_SHARE * tally.total
  if (quest.kind === "wave-tuned") {
    const ofTuned = Object.entries(tally.weapons).reduce((sum, [weapon, count]) => sum + ((tuned[weapon] ?? 0) >= TUNED_TWICE ? count : 0), 0)

    return ofTuned >= WAVE_SHARE * tally.total
  }

  return false
}

/** The smallest wave a goal is counted on: the first, for a player who cleared none. */
export const goalWave = (reached: number): number => Math.min(WAVES.total - 1, Math.max(1, reached - 1))
