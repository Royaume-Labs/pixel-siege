import { deepFreeze } from '../../shared/utils/deep-freeze.ts'
import type { EnemyKind } from './enemies.ts'

/** Tuning shared by every enemy behaviour (legacy `spawnEnemy`/`updateEnemies`). */
export const ENEMY_TUNING = deepFreeze({
  /** Spawn animation time; the enemy does not act meanwhile. */
  spawnTime: 0.55,
  /** Damage is ignored while the remaining spawn time is above this. */
  spawnProtection: 0.25,
  hpPerWave: 0.07,
  speedPerWave: 0.012,
  /** Waves of growth after which health and speed stop rising. */
  maxHpSteps: 39,
  maxSpeedSteps: 14,
  /** Turn rate towards the player, in radians per second. */
  turnRate: 6,
  /** Melee reach beyond the enemy radius. */
  meleeReach: 0.9,
  /**
   * Closest a body and a player stand, beyond the body radius. Nearer, it fills
   * the view. Under `meleeReach`, so its blows still land.
   */
  playerGap: 0.8,
  /** How far past its reach a blow already swung still catches a runner. */
  strikeGrace: 0.6,
  /**
   * Running into a melee body costs this share of its blow, when it has not
   * landed one for `touchCooldown` seconds.
   */
  touchShare: 0.5,
  touchCooldown: 1.2,
  meleeCooldown: 1.15,
  heavyMeleeCooldown: 1.6,
  meleePush: 1.2,
  heavyMeleePush: 3.2,
  /** Distance bands of ranged enemies, as fractions of their range. */
  advanceBeyond: 0.85,
  retreatWithin: 0.42,
  retreatSpeed: 0.9,
  strafeSpeed: 0.6,
  /** Delay left on the fire cooldown once sight is lost. */
  blindFireCooldown: 0.3,
  /** Sight distance of melee enemies. */
  sightDistance: 60,
  /** Height of the eyes above the feet, as a fraction of the body height. */
  eyeRatio: 0.62,
  /** Height aimed at above the player's feet. */
  aimHeight: 1.2,
  hoverHeight: 3.1,
  hoverSwing: 0.35,
  hoverRate: 4,
  spawnHoverHeight: 3,
  separationMargin: 0.15,
  separationForce: 6,
  avoidTime: 1.3,
  stuckTime: 0.18,
  worldMargin: 1.5,
  orbSpeedLift: 1.2,
  orbDamageFactor: 0.85,
  orbGravity: 3,
  orbLife: 4,
  /** Squared horizontal hit distance of an orb. */
  orbHitDistanceSq: 0.6,
  orbHitHeight: 1.1,
  /** How long a corpse stays visible, for the presentation layer. */
  corpseTime: 1.6,
  playerInvulnerability: 0.25,
  playerHurtTime: 0.45,
  hardenedDamageFactor: 0.75,
  vampireHeal: 8,
})

/**
 * Behaviour ids run by each archetype, in order. Movement behaviours come
 * first: `separation` and `avoid-obstacles` adjust the velocity they produced.
 */
export const ENEMY_BEHAVIOUR_PROFILES: Readonly<
  Record<EnemyKind, readonly string[]>
> = deepFreeze({
  grunt: ['chase', 'melee-attack', 'separation', 'avoid-obstacles'],
  runner: ['chase', 'melee-attack', 'separation', 'avoid-obstacles'],
  spitter: ['keep-range', 'ranged-attack', 'separation', 'avoid-obstacles'],
  brute: ['chase', 'melee-attack', 'separation', 'avoid-obstacles'],
  drone: [
    'keep-range',
    'ranged-attack',
    'hover',
    'separation',
    'avoid-obstacles',
  ],
})
