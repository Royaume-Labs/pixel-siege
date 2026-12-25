import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export type DifficultyId = 'easy' | 'normal' | 'hard' | 'nightmare'

export interface DifficultyDefinition {
  /** Stable identifier, also used for the best-score key. */
  id: DifficultyId
  /** Display name (French). */
  label: string
  /** Enemy count multiplier. */
  count: number
  /** Enemy health multiplier. */
  hp: number
  /** Enemy damage multiplier. */
  dmg: number
  /** Enemy speed multiplier (and event timer divisor). */
  speed: number
  /** Score multiplier. */
  scoreMul: number
  /** Loot quality multiplier. */
  loot: number
  /** Starting weapon ids. */
  start: readonly string[]
  /** Starting ammunition multiplier. */
  startAmmo: number
  /** Present in the legacy table but never read. */
  extraHeal: boolean
}

/**
 * Difficulty definitions, keyed by id in the legacy order.
 */
export const DIFFICULTIES: Readonly<
  Record<DifficultyId, DifficultyDefinition>
> = deepFreeze({
  easy: {
    id: 'easy',
    label: 'FACILE',
    count: 0.7,
    hp: 0.7,
    dmg: 0.65,
    speed: 0.9,
    scoreMul: 0.7,
    loot: 1.5,
    start: ['axe'],
    startAmmo: 1.2,
    extraHeal: true,
  },
  normal: {
    id: 'normal',
    label: 'NORMAL',
    count: 1.0,
    hp: 1.0,
    dmg: 1.0,
    speed: 1.0,
    scoreMul: 1.0,
    loot: 1.0,
    start: ['axe'],
    startAmmo: 1.0,
    extraHeal: false,
  },
  hard: {
    id: 'hard',
    label: 'DIFFICILE',
    count: 1.25,
    hp: 1.2,
    dmg: 1.2,
    speed: 1.08,
    scoreMul: 1.5,
    loot: 0.75,
    start: ['axe'],
    startAmmo: 0.85,
    extraHeal: false,
  },
  nightmare: {
    id: 'nightmare',
    label: 'CAUCHEMAR',
    count: 1.5,
    hp: 1.45,
    dmg: 1.4,
    speed: 1.18,
    scoreMul: 2.2,
    loot: 0.55,
    start: ['axe'],
    startAmmo: 0.7,
    extraHeal: false,
  },
})

/** Difficulty of a session, set by how many play it. */
export function squadDifficulty(players: number): keyof typeof DIFFICULTIES {
  if (players > 3) return 'nightmare'
  return players === 3 ? 'hard' : 'normal'
}
