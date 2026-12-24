import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export type EnemyKind = 'grunt' | 'runner' | 'spitter' | 'brute' | 'drone'

export interface EnemyDefinition {
  /** Display name (French). */
  label: string
  /** Base health points. */
  hp: number
  /** Base movement speed. */
  speed: number
  /** Base contact or projectile damage. */
  dmg: number
  /** Collision radius. */
  radius: number
  /** Body height. */
  height: number
  /** Base score on kill. */
  score: number
  /** Hex body colour (0xRRGGBB). */
  col: number
  /** Hex secondary body colour (0xRRGGBB). */
  col2: number
  /** Hex eye colour (0xRRGGBB). */
  eye: number
  /** Attacks at range instead of melee. */
  ranged?: boolean
  /** Ranged attack reach. */
  range?: number
  /** Ranged attack cooldown, in seconds. */
  fireCd?: number
  /** Projectile speed. */
  projSpd?: number
  /** Heavy archetype flag. */
  heavy?: boolean
  /** Hovering archetype flag. */
  flying?: boolean
}

/**
 * Static enemy archetypes, keyed by kind in the legacy order. Runtime enemies
 * scale these values with the difficulty and the wave; the definitions
 * themselves never change.
 */
export const ENEMIES: Readonly<Record<EnemyKind, EnemyDefinition>> = deepFreeze(
  {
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
  },
)
