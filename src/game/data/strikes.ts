import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export type StrikeKind = 'drone' | 'nuke'

export interface StrikeDefinition {
  /** Model of the craft, in `public/assets/models/loot/`. */
  craft: string
  height: number
  speed: number
  /** Distance from the target at which the craft appears. */
  approach: number
  bombs: number
  /** Metres between two impacts along the flight path. */
  spacing: number
  fallSeconds: number
  /** Damage to enemies at the centre, falling to zero at `blastRadius`. */
  damage: number
  blastRadius: number
  /** Players closer than this die, the caller included. */
  lethalRadius: number
  knockRadius: number
  /** Speed given to a player right beside the lethal radius. */
  knockSpeed: number
  /** Buildings closer than this are levelled. */
  levelRadius: number
  /** Ground left deadly behind. */
  zone?: { radius: number; seconds: number; damagePerSecond: number }
}

export const STRIKES: Readonly<Record<StrikeKind, StrikeDefinition>> =
  deepFreeze({
    drone: {
      craft: 'strike-drone',
      height: 45,
      speed: 38,
      approach: 130,
      bombs: 5,
      spacing: 9,
      fallSeconds: 2.4,
      damage: 320,
      blastRadius: 11,
      lethalRadius: 3,
      knockRadius: 20,
      knockSpeed: 18,
      levelRadius: 5,
    },
    nuke: {
      craft: 'strike-plane',
      height: 130,
      speed: 70,
      approach: 420,
      bombs: 1,
      spacing: 0,
      fallSeconds: 5,
      damage: 6000,
      blastRadius: 70,
      lethalRadius: 30,
      knockRadius: 110,
      knockSpeed: 32,
      levelRadius: 40,
      zone: { radius: 42, seconds: 45, damagePerSecond: 25 },
    },
  })

/** How far a strike may be aimed. */
export const STRIKE_RANGE = 220

export type StreakCharge = 'vision' | 'drone' | 'nuke'

/** Kills without being hit that earn each single-use weapon. */
export const STREAK_LEVELS: readonly { kills: number; charge: StreakCharge }[] =
  deepFreeze([
    { kills: 20, charge: 'vision' },
    { kills: 50, charge: 'drone' },
    { kills: 100, charge: 'nuke' },
  ])

export const VISION_SECONDS = 60
