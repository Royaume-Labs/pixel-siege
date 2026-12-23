import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/**
 * @typedef {object} EnemyDefinition
 * @property {string} label Display name (French).
 * @property {number} hp Base health points.
 * @property {number} speed Base movement speed.
 * @property {number} dmg Base contact or projectile damage.
 * @property {number} radius Collision radius.
 * @property {number} height Body height.
 * @property {number} score Base score on kill.
 * @property {number} col Hex body colour (0xRRGGBB).
 * @property {number} col2 Hex secondary body colour (0xRRGGBB).
 * @property {number} eye Hex eye colour (0xRRGGBB).
 * @property {boolean} [ranged] Attacks at range instead of melee.
 * @property {number} [range] Ranged attack reach.
 * @property {number} [fireCd] Ranged attack cooldown, in seconds.
 * @property {number} [projSpd] Projectile speed.
 * @property {boolean} [heavy] Heavy archetype flag.
 * @property {boolean} [flying] Hovering archetype flag.
 */

/**
 * Static enemy archetypes, keyed by kind in the legacy order. Runtime enemies
 * scale these values with the difficulty and the wave; the definitions
 * themselves never change.
 *
 * @type {Readonly<Record<'grunt'|'runner'|'spitter'|'brute'|'drone', EnemyDefinition>>}
 */
export const ENEMIES: Readonly<Record<'grunt' | 'runner' | 'spitter' | 'brute' | 'drone', EnemyDefinition>> = deepFreeze({
  grunt: {
    label: 'Rôdeur',
    hp: 62,
    speed: 3.5,
    dmg: 10,
    radius: 0.46,
    height: 1.9,
    score: 100,
    col: 0x62804f,
    col2: 0x3f5534,
    eye: 0xffe066,
  },
  runner: {
    label: 'Fonceur',
    hp: 38,
    speed: 5.9,
    dmg: 7,
    radius: 0.4,
    height: 1.7,
    score: 130,
    col: 0xc05a48,
    col2: 0x7a3328,
    eye: 0xff6a3c,
  },
  spitter: {
    label: 'Cracheur',
    hp: 60,
    speed: 2.7,
    dmg: 12,
    radius: 0.46,
    height: 1.9,
    score: 170,
    col: 0x6a4a9a,
    col2: 0x3f2a66,
    eye: 0x9dff5e,
    ranged: true,
    range: 13,
    fireCd: 2.1,
    projSpd: 15,
  },
  brute: {
    label: 'Colosse',
    hp: 480,
    speed: 2.35,
    dmg: 26,
    radius: 0.88,
    height: 2.75,
    score: 340,
    col: 0x7a5a3a,
    col2: 0x4a3322,
    eye: 0xff3c3c,
    heavy: true,
  },
  drone: {
    label: 'Drone',
    hp: 48,
    speed: 4.4,
    dmg: 8,
    radius: 0.48,
    height: 0.9,
    score: 190,
    col: 0x3a4a6a,
    col2: 0x1f2a44,
    eye: 0x44d3ff,
    flying: true,
    ranged: true,
    range: 17,
    fireCd: 1.6,
    projSpd: 24,
  },
})
