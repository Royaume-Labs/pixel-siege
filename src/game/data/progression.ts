/*
 * The progression of a player, as numbers only: levels and prestige, what
 * opens at which level, the ROY a wave may pay a player, and the XP a run
 * gives. The server keeps the ledger with it and the game shows what is
 * open: every value is here once.
 */
import type { DifficultyId } from "@/game/data/difficulties"
import type { TuneStat } from "@/game/data/stations"
import { deepFreeze } from "@/shared/utils/deep-freeze"

/** A count: whole, never under zero, nothing for what is not a number. */
const whole = (value: number): number => (Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0)

/** XP of the first level, and what each next one costs more. */
const FIRST_LEVEL_XP = 500
const LEVEL_XP_RISE = 200

/** Levels of a prestige: the last one is held until the player goes prestigious. */
export const PRESTIGE_LEVELS = 50

/** XP going from level `level - 1` to `level` inside a prestige: the XP starts over at each one, the price with it. */
export const xpForLevel = (level: number): number => FIRST_LEVEL_XP + LEVEL_XP_RISE * (level - 1)

/** XP needed to reach `level` since the last prestige. */
export const cumulativeXp = (level: number): number => FIRST_LEVEL_XP * level + (LEVEL_XP_RISE / 2) * level * (level - 1)

/** What a player is, from the XP since their last prestige and the prestiges done before it. */
export interface Standing {
  /**
   * Level inside the current prestige, 0 to `PRESTIGE_LEVELS`. The last
   * one is a resting state: going prestigious is the player's choice, which
   * the server counts, so the XP alone never leaves it.
   */
  level: number
  /** Prestiges done before the current one. */
  prestige: number
  /** XP earned inside the current level; at the last one, what is earned beyond it. */
  into: number
  /** XP the next level costs: 0 at the last one, which has none, `ready` says the rest. */
  needed: number
  /** The last level is reached: the player may go prestigious, and has not yet. */
  ready: boolean
}

/** The level the XP reaches inside a prestige, before the last one holds it. */
const levelFromXp = (xp: number): number => {
  const earned = whole(xp)
  const half = LEVEL_XP_RISE / 2
  const linear = FIRST_LEVEL_XP - half

  // The root of `C(n) = xp`, set back in line where the square root rounds.
  let level = Math.floor((-linear + Math.sqrt(linear * linear + 4 * half * earned)) / (2 * half))

  if (cumulativeXp(level) > earned) level -= 1
  if (cumulativeXp(level + 1) <= earned) level += 1

  return level
}

/**
 * The standing of a player from the XP earned since their last prestige and
 * the prestiges already done.
 */
export const standingFromXp = (xp: number, prestiges = 0): Standing => {
  const earned = whole(xp)
  const level = Math.min(PRESTIGE_LEVELS, levelFromXp(earned))
  const ready = level === PRESTIGE_LEVELS

  return {
    level,
    prestige: whole(prestiges),
    into: earned - cumulativeXp(level),
    needed: ready ? 0 : xpForLevel(level + 1),
    ready,
  }
}

/** What a level opens besides a weapon, a mod, a tune or a difficulty. */
export type FeatureId =
  | "daily-quests"
  | "medkits"
  | "grenades"
  | "armory-reroll"
  | "starting-main-weapon"
  | "forge"
  | "starting-sidearm"
  | "weekly-quest"
  | "siege-mode"
  | "crosshair"
  | "fourth-mod"
  | "fourth-daily-quest"
  | "card-frame"

/** What opens at a level. */
export interface Unlocks {
  readonly level: number
  readonly weapons: readonly string[]
  readonly mods: readonly string[]
  readonly tunes: readonly TuneStat[]
  readonly difficulties: readonly DifficultyId[]
  readonly features: readonly FeatureId[]
}

const NOTHING: readonly never[] = deepFreeze([])

const opens = (level: number, opened: Partial<Omit<Unlocks, "level">> = {}): Unlocks => ({
  level,
  weapons: opened.weapons ?? NOTHING,
  mods: opened.mods ?? NOTHING,
  tunes: opened.tunes ?? NOTHING,
  difficulties: opened.difficulties ?? NOTHING,
  features: opened.features ?? NOTHING,
})

/**
 * What opens at each level, a level left out opening nothing more. The
 * mods come in the order of `MODS` by rarity, a rare a level from the
 * eighth. The grenade thrown by hand is no weapon to unlock: it is bought
 * at the station and never found in a run.
 */
export const LEVEL_UNLOCKS: readonly Unlocks[] = deepFreeze([
  opens(0, {
    weapons: ["pistol", "smg"],
    mods: ["fastreload", "rapidfire", "bigmag", "scavenger", "siphon", "steady"],
    difficulties: ["easy", "normal"],
  }),
  opens(1, {
    weapons: ["shotgun", "compact-pistol"],
    features: ["daily-quests"],
  }),
  opens(2, {
    weapons: ["semi-automatic-pistol"],
    features: ["medkits"],
  }),
  opens(3, {
    weapons: ["rifle"],
    features: ["grenades"],
  }),
  opens(4, {
    weapons: ["machette"],
    features: ["armory-reroll"],
  }),
  opens(5, {
    weapons: ["tactical-carbine"],
    features: ["starting-main-weapon"],
  }),
  opens(6, {
    weapons: ["suppressed-machine-gun"],
    tunes: ["damage"],
  }),
  opens(7, {
    weapons: ["semi-automatic-shotgun"],
    tunes: ["accuracy"],
  }),
  opens(8, {
    weapons: ["high-capacity-machine-gun"],
    mods: ["hawk"],
  }),
  opens(9, {
    weapons: ["axe"],
    tunes: ["magazine"],
  }),
  opens(10, {
    weapons: ["vector"],
    mods: ["shieldplus"],
    tunes: ["rate"],
    difficulties: ["hard"],
  }),
  opens(11, {
    weapons: ["magnum-revolver"],
    mods: ["dashplus"],
  }),
  opens(12, {
    weapons: ["battle-axe"],
    mods: ["vampire"],
    tunes: ["reload"],
  }),
  opens(13, {
    weapons: ["burst-rifle"],
    mods: ["lucky"],
  }),
  opens(14, {
    weapons: ["heavy-assault-rifle"],
    mods: ["regen"],
    features: ["forge"],
  }),
  opens(15, {
    weapons: ["high-rate-machine-gun"],
    mods: ["laststand"],
  }),
  opens(16, {
    weapons: ["sniper"],
    mods: ["hardened"],
    tunes: ["crit"],
  }),
  opens(17, {
    mods: ["piercing"],
  }),
  opens(18, {
    weapons: ["belt-fed-machine-gun"],
    mods: ["explosive"],
    features: ["starting-sidearm"],
  }),
  opens(19, {
    weapons: ["m249"],
    mods: ["overdrive"],
    tunes: ["pierce"],
  }),
  opens(20, {
    weapons: ["railgun"],
    difficulties: ["nightmare"],
  }),
  opens(21, {
    weapons: ["heavy-machine-gun"],
  }),
  opens(22, {
    weapons: ["semi-automatic-sniper-rifle"],
  }),
  // The base of the machine guns is no weapon: the shotgun left out of the list takes its place.
  opens(23, {
    weapons: ["mossberg500"],
  }),
  opens(24, {
    weapons: ["automatic-shotgun"],
  }),
  opens(25, {
    features: ["weekly-quest"],
  }),
  opens(26, {
    weapons: ["explosive-grenade-launcher"],
  }),
  opens(27, {
    weapons: ["katana"],
  }),
  opens(28, {
    weapons: ["rocket"],
  }),
  opens(29, {
    weapons: ["tesla"],
  }),
  opens(30, {
    weapons: ["heavy-sniper-rifle"],
    features: ["siege-mode"],
  }),
  opens(35, {
    weapons: ["anti-materiel-rifle"],
    features: ["crosshair"],
  }),
  opens(40, {
    features: ["fourth-mod"],
  }),
  opens(45, {
    features: ["fourth-daily-quest", "card-frame"],
  }),
])

const cumulative = (level: number): Unlocks => {
  const rows = LEVEL_UNLOCKS.filter((row) => row.level <= level)

  return {
    level,
    weapons: rows.flatMap(({ weapons }) => weapons),
    mods: rows.flatMap(({ mods }) => mods),
    tunes: rows.flatMap(({ tunes }) => tunes),
    difficulties: rows.flatMap(({ difficulties }) => difficulties),
    features: rows.flatMap(({ features }) => features),
  }
}

/** Everything open at each level, from 0 to `PRESTIGE_LEVELS`. */
const OPEN_AT_LEVEL: readonly Unlocks[] = deepFreeze(Array.from({ length: PRESTIGE_LEVELS + 1 }, (_, level) => cumulative(level)))

/** Everything open at a level of the current prestige; above the last level reads as the last one. */
export const unlocksAt = (level: number): Unlocks => OPEN_AT_LEVEL[Math.min(PRESTIGE_LEVELS, whole(level))]

/** Weapons open at a level. */
export const weaponsAt = (level: number): readonly string[] => unlocksAt(level).weapons

/** Mods open at a level. */
export const modsAt = (level: number): readonly string[] => unlocksAt(level).mods

/** Tunes open at a level. */
export const tunesAt = (level: number): readonly TuneStat[] => unlocksAt(level).tunes

/** Difficulties open at a level. */
export const difficultiesAt = (level: number): readonly DifficultyId[] => unlocksAt(level).difficulties

/** Features open at a level. */
export const featuresAt = (level: number): readonly FeatureId[] => unlocksAt(level).features

/** ROY a player of level 0 can get from a wave, and what each step adds. */
const ROY_FIRST_CAP = 200
const ROY_STEP_LEVELS = 3
const ROY_STEP_RISE = 100
const ROY_STEPS = 4

/** From that level on, the cap rises by a step a level, rounded to `ROY_RAMP_ROUND`. */
const ROY_RAMP_FROM = 16
const ROY_RAMP_FIRST = 700
const ROY_RAMP_STEP = 336
const ROY_RAMP_ROUND = 50

/** Where the ramp stops, and the cap a share of 1 is taken on. */
export const ROY_FULL_CAP = 12000

/** What a prestige adds to the cap, and how many prestiges add it. */
export const ROY_PRESTIGE_BONUS = 1000
const ROY_BONUS_PRESTIGES = 3

const rounded = (value: number, step: number) => Math.round(value / step) * step

const levelRoyCap = (level: number): number =>
  level < ROY_RAMP_FROM
    ? ROY_FIRST_CAP + ROY_STEP_RISE * Math.min(ROY_STEPS, Math.floor(level / ROY_STEP_LEVELS))
    : Math.min(ROY_FULL_CAP, rounded(ROY_RAMP_FIRST + (level - ROY_RAMP_FROM) * ROY_RAMP_STEP, ROY_RAMP_ROUND))

/**
 * The ROY cap of a player, from their level inside the prestige and the
 * prestiges gone through. The share of it multiplies every wave payout.
 */
export const royCap = (level: number, prestige: number): number =>
  levelRoyCap(Math.min(PRESTIGE_LEVELS, whole(level))) + ROY_PRESTIGE_BONUS * Math.min(ROY_BONUS_PRESTIGES, whole(prestige))

/** The share of the full cap in a cap. */
export const royShare = (cap: number): number => cap / ROY_FULL_CAP

/** XP of a wave cleared at multiplier 1. */
const WAVE_XP = 10

/**
 * XP of a wave cleared. The multiplier is the `scoreMul` of the difficulty
 * of the run, as `killXp` takes it too.
 */
export const waveXp = (wave: number, multiplier: number): number => Math.round(WAVE_XP * wave * multiplier)

/** XP of the kills of a wave or of a run. */
export const killXp = (kills: number, multiplier: number): number => Math.round(kills * multiplier)

/** XP of the first fall of the king. */
export const KING_FIRST_FALL_XP = 500

/**
 * XP that waves and kills give in full a day: a quarter beyond. Quest and
 * boost XP are not subject to it: the caller passes waves and kills alone.
 */
export const DAILY_SOFT_CAP = 5000
export const SOFT_CAP_SHARE = 0.25

/** What a gain of waves and kills yields, from what they gave already in the day. */
export const xpAfterSoftCap = (earnedToday: number, gained: number): number => {
  const gain = whole(gained)
  const full = Math.min(gain, Math.max(0, DAILY_SOFT_CAP - whole(earnedToday)))

  return Math.round(full + (gain - full) * SOFT_CAP_SHARE)
}

/** What an XP boost multiplies what it covers by, while it runs. */
export const BOOST_MULTIPLIER = 2

/** An XP under a boost. */
export const withBoost = (xp: number): number => xp * BOOST_MULTIPLIER

/** What a player of before the progression is known for. */
export interface Conversion {
  bestWave: number
  runs: number
  kills: number
}

/** XP of a player of before: per wave of their best run, per run, per ten kills. */
const CONVERTED_PER_BEST_WAVE = 100
const CONVERTED_PER_RUN = 200
const CONVERTED_PER_KILLS = 10

/** The XP a player of before starts with. The server makes it once, the day the progression comes. */
export const convertedXp = ({ bestWave, runs, kills }: Conversion): number =>
  bestWave * CONVERTED_PER_BEST_WAVE + runs * CONVERTED_PER_RUN + Math.floor(kills / CONVERTED_PER_KILLS)
