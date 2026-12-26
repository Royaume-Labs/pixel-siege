/*
 * The last fight of Operation Royaume: the zombified king sleeps on his throne
 * in the court of the castle, his tiger beside him.
 */
import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export const BOSS = deepFreeze({
  king: 'zombie-king',
  tiger: 'zombie-tiger',
  /** Where the throne stands, facing south. */
  throne: { x: 0, z: -524.5 },
  /** Offset of the tiger from the throne, as the models were posed. */
  tigerOffset: { x: -2.625, z: 0.625 },
  /** A player this close wakes them. */
  wakeDistance: 26,
  /** The king rises first, the tiger this long after. */
  tigerDelay: 3,
  /** One entry per third of the health bar, from full to empty. */
  stages: [
    { damageTaken: 1, speed: 1, damage: 1, blows: 3 },
    { damageTaken: 0.6, speed: 1.15, damage: 1.2, blows: 5 },
    { damageTaken: 0.35, speed: 1.3, damage: 1.45, blows: 6 },
  ],
  /** Zombies he called alive at once. */
  maxSummoned: 24,
  /** Share of his health which, lost, brings the king to his knees. */
  kneelShare: 0.12,
  /** Extra health of the king and his tiger per player past the first. */
  healthPerExtraPlayer: 0.5,
  /** Seconds the death of the king is watched before the victory. */
  victoryDelay: 9,
})
