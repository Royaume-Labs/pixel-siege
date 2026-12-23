import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/**
 * The legacy file has no `EVENTS` table: every event parameter is written
 * inline in `startEvent`, `updateEvents`, `addMeteor`, `updateMeteors`,
 * `addSupplyChest` and `updateChests`. This module gathers those values
 * verbatim, without scheduling or execution logic.
 *
 * Visual tuning that only affects rendering (ring/beam colours, particle
 * bursts, fog overlay opacity) stays in the legacy render code and is not part
 * of the data layer.
 */

/** Event kinds, in the legacy `EVENT_KINDS` order (uniform pick). */
export const EVENT_KINDS: readonly EventKind[] = deepFreeze<EventKind[]>([
  'meteor',
  'shower',
  'supply',
  'storm',
  'quake',
])

export type EventKind = 'meteor' | 'shower' | 'supply' | 'storm' | 'quake'

export interface EventSchedulingDefinition {
  /** `G.eventTimer` in the initial `G` literal. */
  defaultTimer: number
  /** `G.eventTimer` assigned by `startGame`. */
  startTimer: number
  /** Minimum delay before the next event. */
  intervalMin: number
  /** Maximum delay before the next event. */
  intervalMax: number
  /** Difficulty speed is clamped to this floor before dividing the delay. */
  minSpeedDivisor: number
  /** First wave where events can fire. */
  minWave: number
  /** Waves below this value only allow meteor events. */
  earlyWaveLimit: number
  /** Event kinds replaced by `earlyWaveFallback`. */
  earlyWaveBlocked: readonly EventKind[]
  /** Event kind used instead of the blocked ones. */
  earlyWaveFallback: EventKind
}

/** @type {EventSchedulingDefinition} */
export const EVENT_SCHEDULING: EventSchedulingDefinition = deepFreeze({
  defaultTimer: 20,
  startTimer: 18,
  intervalMin: 17,
  intervalMax: 28,
  minSpeedDivisor: 0.8,
  minWave: 1,
  earlyWaveLimit: 2,
  earlyWaveBlocked: ['shower', 'quake'],
  earlyWaveFallback: 'meteor',
})

export interface MeteorFallDefinition {
  /** Time between the end of the warning and impact, in seconds. */
  fallDuration: number
  /** Height at which the meteor appears. */
  startHeight: number
  /** Height passed to `explode` on impact. */
  impactHeight: number
  explosion: {
    radius: number
    enemyDamage: number
    playerDamage: number
    worldDamage: number
  }
}

/** Shared by every meteor of a shower and by the single meteor event. */
const METEOR_FALL = deepFreeze<MeteorFallDefinition>({
  fallDuration: 0.72,
  startHeight: 70,
  impactHeight: 0.8,
  explosion: {
    radius: 5.2,
    enemyDamage: 130,
    playerDamage: 42,
    worldDamage: 95,
  },
})

export interface EventDefinition {
  /** Event kind. */
  id: EventKind
  /** Meteors or chests spawned. */
  count?: number
  /** Distance from the player (meteor/shower/supply). */
  spawnDistance?: { min: number; max: number; sqrtDistribution?: boolean }
  /** Clamp margin from the arena edge (`HALF - spawnMargin`). */
  spawnMargin?: number
  /** Warning duration before impact (meteor/shower). */
  warn?: number | { base: number; step: number }
  /** Initial negative time offset before the warning starts. */
  delay?: number
  /** Fall and impact configuration. */
  meteor?: MeteorFallDefinition
  /** Supply chest configuration. */
  chest?: {
    fallDuration: number
    lootMultiplier: number
    placement: { attempts: number; jitter: number; radius: number }
  }
  /** Storm/quake duration, in seconds. */
  duration?: number
  /** Fog density multiplier during a storm. */
  fogMultiplier?: number
  /** Camera shake applied when the quake starts. */
  initialShake?: number
  /** Shake oscillation during a quake. */
  shake?: { amplitude: number; waveAmplitude: number; waveFrequency: number }
  /** Destructible collider damage around the player on quake. */
  colliderDamage?: { radius: number; destructibleDamage: number }
}

/**
 * World event definitions, keyed by kind. They describe what each event does
 * at the data level only; scheduling, RNG draw order and execution belong to
 * the future event system.
 */
export const EVENTS: Readonly<Record<EventKind, EventDefinition>> = deepFreeze({
  meteor: {
    id: 'meteor',
    count: 1,
    spawnDistance: { min: 4, max: 14 },
    spawnMargin: 4,
    warn: 1.5,
    delay: 0,
    meteor: METEOR_FALL,
  },
  shower: {
    id: 'shower',
    count: 8,
    spawnDistance: { min: 5, max: 24, sqrtDistribution: true },
    spawnMargin: 4,
    warn: { base: 1.3, step: 0.32 },
    delay: 0,
    meteor: METEOR_FALL,
  },
  supply: {
    id: 'supply',
    count: 2,
    spawnDistance: { min: 5, max: 13 },
    chest: {
      fallDuration: 0.95,
      lootMultiplier: 1.3,
      placement: { attempts: 20, jitter: 3, radius: 1.0 },
    },
  },
  storm: {
    id: 'storm',
    duration: 13,
    fogMultiplier: 3.0,
  },
  quake: {
    id: 'quake',
    duration: 2.2,
    initialShake: 0.9,
    shake: { amplitude: 0.45, waveAmplitude: 0.3, waveFrequency: 22 },
    colliderDamage: { radius: 18, destructibleDamage: 55 },
  },
})
