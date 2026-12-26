import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/**
 * How a body is built, which decides where shots count and how it falls:
 * `upright` stands on its legs, `low` carries its head in front and drops on
 * its belly, `flying` keeps its height whatever it loses.
 */
export type Posture = 'upright' | 'low' | 'flying'

export interface Anatomy {
  posture: Posture
  head: boolean
  /** Arms, claws or wings. */
  arms: boolean
  legs: boolean
}

function body(posture: Posture, parts: string): Anatomy {
  return {
    posture,
    head: parts.includes('head'),
    arms: parts.includes('arms'),
    legs: parts.includes('legs'),
  }
}

const HUMANOID = body('upright', 'head arms legs')
const BEAST = body('low', 'head legs')
const CLAWED = body('low', 'head arms legs')
const WINGED = body('flying', 'head arms legs')
const HEAD_ONLY = body('low', 'head')

/**
 * Every kind that is not a plain humanoid. `null`: no part to aim at, pieces
 * fall off as health drops (swarms, rotors). `wounds.test.ts` checks the table
 * against the models.
 */
const ANATOMIES: Readonly<Record<string, Anatomy | null>> = {
  // The bosses keep all their parts.
  'zombie-king': body('upright', ''),
  'zombie-tiger': body('low', ''),
  'alpha-hound': BEAST,
  'bat-swarm': null,
  bear: BEAST,
  boar: BEAST,
  'bomber-drone': null,
  'brood-mother': HUMANOID,
  'brood-mother-spawn': HUMANOID,
  crawler: body('low', 'head arms'),
  'crawler-mine': body('low', 'legs'),
  'crow-flock': null,
  drone: null,
  'dune-crawler': BEAST,
  'giant-centipede': BEAST,
  'giant-crab': CLAWED,
  'giant-spider': BEAST,
  'giant-toad': BEAST,
  'giant-wasp': WINGED,
  'gun-walker': BEAST,
  hound: BEAST,
  'jellyfish-floater': null,
  mimic: body('low', 'legs'),
  'mortar-unit': HEAD_ONLY,
  'plague-stag': BEAST,
  'rat-swarm': null,
  'repair-bot': body('upright', 'head arms'),
  'sand-burrower': HEAD_ONLY,
  'saw-bot': null,
  scorpion: CLAWED,
  'scout-drone': null,
  'sentry-turret': HEAD_ONLY,
  'sky-reaper': body('flying', 'head arms'),
  'sky-reaper-spawn': body('flying', 'head arms'),
  'smoke-wraith': body('flying', 'head arms'),
  snake: HEAD_ONLY,
  spiderling: BEAST,
  vulture: WINGED,
  'war-mech': HUMANOID,
  // No clip drags it without legs, and its plates stay on.
  'zombie-armored': body('upright', 'head'),
  'zombie-mutant': body('upright', 'head'),
}

export function anatomyOf(kind: string) {
  return Object.hasOwn(ANATOMIES, kind) ? ANATOMIES[kind] : HUMANOID
}

/** Built rather than born: they spark instead of bleeding. */
export const MACHINE_KINDS: ReadonlySet<string> = new Set([
  'bomber-drone',
  'crawler-mine',
  'drone',
  'gun-walker',
  'mortar-unit',
  'repair-bot',
  'saw-bot',
  'scout-drone',
  'security-robot',
  'sentry-turret',
  'war-mech',
])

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
  /** Low bodies, as shares of the height. */
  lowHeadFrom: 0.65,
  lowLegsBelow: 0.35,
})
