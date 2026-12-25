/**
 * Built-in status capabilities.
 *
 * Contract (`CAPABILITY_KINDS.STATUS`):
 * - `create(config)` → mutable per-host state object;
 * - `apply(state, config, application)` → add one application to the state;
 * - `tick(state, config, dt)` → advance durations, buildup and expiry;
 * - `movementScale(state, config)` → movement multiplier in `[0, 1]`;
 * - optional `active(state, config)` → whether the effect is still relevant.
 *
 * The legacies use no status effect; `bind` is the reusable capability behind
 * the SDK "wrapping" concept (toilet paper, stretch film, nets, foam…): every
 * application adds buildup, movement slows down as buildup rises and the
 * target is immobilized once the threshold is reached, until the effect
 * expires or is removed.
 */

import type { StatusApplication, StatusCapability } from '../types.ts'

export interface BindState {
  buildup: number
  remaining: number
  immobilized: boolean
  strength: number
}

export interface BindConfig {
  threshold?: number
  buildup?: number
  duration?: number
  immobilizeDuration?: number
  escapeRate?: number
  decayRate?: number
  immobilizedScale?: number
  minMoveScale?: number
}

function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value
}

export const bindStatus: Readonly<
  Required<StatusCapability<BindState, BindConfig>>
> = Object.freeze({
  create() {
    return {
      buildup: 0,
      remaining: 0,
      immobilized: false,
      strength: 0,
    }
  },

  apply(
    state: BindState,
    config: BindConfig = {},
    application: StatusApplication = {},
  ) {
    const threshold = config.threshold ?? 1
    const amount = application.buildup ?? config.buildup ?? 0.25
    state.buildup = clamp(state.buildup + amount, 0, threshold)
    state.strength = state.buildup
    const duration = config.duration ?? 4
    const immobilizeDuration = config.immobilizeDuration ?? duration
    if (state.buildup >= threshold) {
      state.immobilized = true
      state.remaining = Math.max(state.remaining, immobilizeDuration)
    } else {
      state.remaining = Math.max(state.remaining, duration)
    }
    return state
  },

  tick(state: BindState, config: BindConfig = {}, dt: number) {
    if (state.remaining <= 0 && state.buildup <= 0) return state
    const escapeRate = config.escapeRate ?? 0

    if (state.immobilized) {
      state.remaining -= dt
      if (escapeRate > 0) {
        state.buildup = Math.max(
          0,
          state.buildup - escapeRate * (config.threshold ?? 1) * dt,
        )
        if (state.buildup < (config.threshold ?? 1) * 0.5) {
          state.immobilized = false
        }
      }
      if (state.remaining <= 0) {
        state.immobilized = false
        state.buildup = 0
        state.remaining = 0
      }
      return state
    }

    state.remaining -= dt
    const decay = config.decayRate ?? 0.1
    state.buildup = Math.max(0, state.buildup - decay * dt)
    if (state.remaining <= 0) {
      state.buildup = 0
      state.remaining = 0
    }
    state.strength = state.buildup
    return state
  },

  movementScale(state: BindState, config: BindConfig = {}) {
    if (state.buildup <= 0 && !state.immobilized) return 1
    if (state.immobilized) return config.immobilizedScale ?? 0
    const threshold = config.threshold ?? 1
    const minScale = config.minMoveScale ?? 0.25
    const ratio = clamp(state.buildup / threshold, 0, 1)
    return 1 - (1 - minScale) * ratio
  },

  active(state: BindState) {
    return state.buildup > 0 || state.remaining > 0 || state.immobilized
  },
})

export interface TimedState {
  remaining: number
}

/**
 * A plain condition that lasts a while: what it does is up to whoever reads
 * it (a blinded monster does not act, a shrunk one hits less).
 */
export const timedStatus: Readonly<
  Required<StatusCapability<TimedState, { duration?: number }>>
> = Object.freeze({
  create: () => ({ remaining: 0 }),
  apply(state: TimedState, config: { duration?: number } = {}) {
    state.remaining = Math.max(state.remaining, config.duration ?? 4)
    return state
  },
  tick(state: TimedState, _config: object, dt: number) {
    state.remaining = Math.max(0, state.remaining - dt)
    return state
  },
  movementScale: () => 1,
  active: (state: TimedState) => state.remaining > 0,
})

export interface BurnState extends TimedState {
  clock: number
  /** Damage waiting to be dealt by the system that owns the target. */
  due: number
  damage: number
  source: unknown
}

/** Seconds between two bites of a burn. */
const BURN_PULSE = 0.5

/** Damage over time, dealt in pulses so that each one reads as a number. */
export const burnStatus: Readonly<
  Required<StatusCapability<BurnState, { duration?: number; damage?: number }>>
> = Object.freeze({
  create: () => ({
    remaining: 0,
    clock: 0,
    due: 0,
    damage: 0,
    source: null as unknown,
  }),
  apply(
    state: BurnState,
    config: { duration?: number; damage?: number } = {},
    application: StatusApplication = {},
  ) {
    state.remaining = Math.max(state.remaining, config.duration ?? 3)
    state.damage = config.damage ?? 4
    state.source = application.source ?? state.source
    return state
  },
  tick(state: BurnState, _config: object, dt: number) {
    const burning = Math.min(dt, state.remaining)
    state.remaining -= burning
    state.clock += burning
    while (state.clock >= BURN_PULSE) {
      state.clock -= BURN_PULSE
      state.due += state.damage
    }
    return state
  },
  movementScale: () => 1,
  active: (state: BurnState) => state.remaining > 0 || state.due > 0,
})

/** A bubble lifts its target and all but stops it. */
export const floatStatus = Object.freeze({
  ...timedStatus,
  movementScale: (state: TimedState) => (state.remaining > 0 ? 0.15 : 1),
})

/** Built-in status capabilities, keyed by capability id. */
export const BUILTIN_STATUSES = Object.freeze({
  bind: bindStatus,
  blind: timedStatus,
  shrink: timedStatus,
  slip: timedStatus,
  dance: timedStatus,
  float: floatStatus,
  burn: burnStatus,
})
