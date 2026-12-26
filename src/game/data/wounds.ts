import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/** Parts a body can lose, which also decides where shots count. */
export interface Anatomy {
  head: boolean
  arms: boolean
  legs: boolean
}

const WHOLE: Anatomy = { head: true, arms: true, legs: true }
const HEAD_ONLY: Anatomy = { head: true, arms: false, legs: false }
const SOLID: Anatomy = { head: false, arms: false, legs: false }

/** The kinds that keep some of their parts. */
const ANATOMIES: Readonly<Record<string, Anatomy>> = {
  'zombie-king': SOLID,
  'zombie-tiger': SOLID,
  // No clip drags it without legs, and its plates stay on.
  'zombie-armored': HEAD_ONLY,
  'zombie-mutant': HEAD_ONLY,
}

export function anatomyOf(kind: string): Anatomy {
  return ANATOMIES[kind] ?? WHOLE
}

/** Damage multipliers and breaking points, as shares of the maximum health. */
export const WOUND_TUNING = deepFreeze({
  damageFactor: { head: 3, torso: 1, arm: 0.6, legs: 0.75 },
  armBreak: 0.35,
  legsBreak: 0.45,
  /** Torso damage one shot must deal to open a hole. */
  holeBreak: 0.3,
  maxHoles: 3,
  /** Zones, as shares of the body height. */
  headFrom: 0.8,
  legsBelow: 0.45,
  /** Distances from the middle of the body, in metres. */
  headHalfWidth: 0.22,
  armFrom: 0.2,
  crawlHeadForward: 0.2,
  crawlHeightFactor: 0.45,
  crawlSpeedFactor: 0.45,
})
