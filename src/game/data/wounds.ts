import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/** Kinds that can be taken apart. One zombie first, to be judged in play. */
export const DISMEMBERABLE_KINDS: ReadonlySet<string> = new Set(['shambler'])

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
