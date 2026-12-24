import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/**
 * Kinds whose model has no head, arms and legs of its own (animals, swarms,
 * drones): they stay in one piece. `wounds.test.ts` checks the list against the
 * models.
 */
const WHOLE_KINDS: ReadonlySet<string> = new Set([
  'alpha-hound',
  'bat-swarm',
  'bear',
  'boar',
  'bomber-drone',
  'brood-mother',
  'brood-mother-spawn',
  'crawler',
  'crawler-mine',
  'crow-flock',
  'drone',
  'dune-crawler',
  'giant-centipede',
  'giant-crab',
  'giant-spider',
  'giant-toad',
  'giant-wasp',
  'gun-walker',
  'hound',
  'jellyfish-floater',
  'mimic',
  'mortar-unit',
  'plague-stag',
  'rat-swarm',
  'repair-bot',
  'sand-burrower',
  'saw-bot',
  'scorpion',
  'scout-drone',
  'sentry-turret',
  'sky-reaper',
  'sky-reaper-spawn',
  'smoke-wraith',
  'snake',
  'spiderling',
  'vulture',
  'war-mech',
])

export function isDismemberable(kind: string) {
  return !WHOLE_KINDS.has(kind)
}

/** Built rather than born: they spark instead of bleeding. */
export const MACHINE_KINDS: ReadonlySet<string> = new Set(['security-robot'])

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
