import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/**
 * @typedef {object} DifficultyDefinition
 * @property {string} id Stable identifier, also used for the best-score key.
 * @property {string} label Display name (French).
 * @property {number} count Enemy count multiplier.
 * @property {number} hp Enemy health multiplier.
 * @property {number} dmg Enemy damage multiplier.
 * @property {number} speed Enemy speed multiplier (and event timer divisor).
 * @property {number} scoreMul Score multiplier.
 * @property {number} loot Loot quality multiplier.
 * @property {readonly string[]} start Starting weapon ids.
 * @property {number} startAmmo Starting ammunition multiplier.
 * @property {boolean} extraHeal Present in the legacy table but never read.
 */

/**
 * Difficulty definitions, keyed by id in the legacy order.
 *
 * @type {Readonly<Record<'easy'|'normal'|'hard'|'nightmare', DifficultyDefinition>>}
 */
export const DIFFICULTIES: Readonly<Record<'easy' | 'normal' | 'hard' | 'nightmare', DifficultyDefinition>> = deepFreeze({
  easy: {
    id: 'easy',
    label: 'FACILE',
    count: 0.7,
    hp: 0.7,
    dmg: 0.65,
    speed: 0.9,
    scoreMul: 0.7,
    loot: 1.5,
    start: ['pistol', 'smg'],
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
    start: ['pistol'],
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
    start: ['pistol'],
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
    start: ['pistol'],
    startAmmo: 0.7,
    extraHeal: false,
  },
})
