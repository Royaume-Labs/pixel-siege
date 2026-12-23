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
export const EVENT_KINDS = deepFreeze([
  'meteor',
  'shower',
  'supply',
  'storm',
  'quake',
])

/**
 * @typedef {object} EventSchedulingDefinition
 * @property {number} defaultTimer `G.eventTimer` in the initial `G` literal.
 * @property {number} startTimer `G.eventTimer` assigned by `startGame`.
 * @property {number} intervalMin Minimum delay before the next event.
 * @property {number} intervalMax Maximum delay before the next event.
 * @property {number} minSpeedDivisor Difficulty speed is clamped to this floor before dividing the delay.
 * @property {number} minWave First wave where events can fire.
 * @property {number} earlyWaveLimit Waves below this value only allow meteor events.
 * @property {readonly string[]} earlyWaveBlocked Event kinds replaced by `earlyWaveFallback`.
 * @property {string} earlyWaveFallback Event kind used instead of the blocked ones.
 */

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

/**
 * @typedef {object} MeteorFallDefinition
 * @property {number} fallDuration Time between the end of the warning and impact, in seconds.
 * @property {number} startHeight Height at which the meteor appears.
 * @property {number} impactHeight Height passed to `explode` on impact.
 * @property {{radius:number, enemyDamage:number, playerDamage:number, worldDamage:number}} explosion
 */

/** Shared by every meteor of a shower and by the single meteor event. */
const METEOR_FALL = deepFreeze({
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

/**
 * @typedef {object} EventDefinition
 * @property {string} id Event kind.
 * @property {number} [count] Meteors or chests spawned.
 * @property {{min:number, max:number, sqrtDistribution?:boolean}} [spawnDistance] Distance from the player (meteor/shower/supply).
 * @property {number} [spawnMargin] Clamp margin from the arena edge (`HALF - spawnMargin`).
 * @property {number|{base:number, step:number}} [warn] Warning duration before impact (meteor/shower).
 * @property {number} [delay] Initial negative time offset before the warning starts.
 * @property {MeteorFallDefinition} [meteor] Fall and impact configuration.
 * @property {{fallDuration:number, lootMultiplier:number, placement:{attempts:number, jitter:number, radius:number}}} [chest] Supply chest configuration.
 * @property {number} [duration] Storm/quake duration, in seconds.
 * @property {number} [fogMultiplier] Fog density multiplier during a storm.
 * @property {number} [initialShake] Camera shake applied when the quake starts.
 * @property {{amplitude:number, waveAmplitude:number, waveFrequency:number}} [shake] Shake oscillation during a quake.
 * @property {{radius:number, destructibleDamage:number}} [colliderDamage] Destructible collider damage around the player on quake.
 */

/**
 * World event definitions, keyed by kind. They describe what each event does
 * at the data level only; scheduling, RNG draw order and execution belong to
 * the future event system.
 *
 * @type {Readonly<Record<'meteor'|'shower'|'supply'|'storm'|'quake', EventDefinition>>}
 */
export const EVENTS: Readonly<Record<'meteor' | 'shower' | 'supply' | 'storm' | 'quake', EventDefinition>> = deepFreeze({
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
