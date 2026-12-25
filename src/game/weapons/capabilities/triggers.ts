/**
 * Built-in trigger capabilities.
 *
 * Contract (`CAPABILITY_KINDS.TRIGGER`):
 * `fire(state, input, config) => number of shots requested this frame`.
 * `state` is the per-instance `runtime.triggerState` object, `input` is
 * `{ pressed, held, dt }` and `config` is the trigger descriptor of the
 * weapon definition (minus its `type`). Returning 0 fires nothing; returning
 * `n` asks the combat system to try firing `n` times, gated by the weapon
 * cooldown exactly like the legacy `tryFire()`.
 */

import type { CapabilityConfig, TriggerInput, TriggerState } from '../types.ts'

export interface BurstConfig extends CapabilityConfig {
  count?: number
  interval?: number
}

/** Legacy `auto: false`: one shot per mouse press. */
export const tapTrigger = Object.freeze({
  fire(_state: TriggerState, input: TriggerInput) {
    return input.pressed ? 1 : 0
  },
})

/** Legacy `auto: true` (and legacy melee): one shot while the trigger is held. */
export const automaticTrigger = Object.freeze({
  fire(_state: TriggerState, input: TriggerInput) {
    return input.held ? 1 : 0
  },
})

/**
 * Burst trigger: a single press arms `config.count` shots spaced by
 * `config.interval` seconds. Demonstrates a stateful trigger capability.
 */
export const burstTrigger = Object.freeze({
  fire(state: TriggerState, input: TriggerInput, config: BurstConfig = {}) {
    const count = config.count ?? 3
    const interval = config.interval ?? 0.08
    if (state.remaining === undefined) {
      state.remaining = 0
      state.timer = 0
    }
    if (input.pressed && state.remaining! <= 0) {
      state.remaining = count
      state.timer = 0
    }
    if (state.remaining! <= 0) return 0

    state.timer! -= input.dt ?? 0
    if (state.timer! > 0) return 0
    state.remaining! -= 1
    state.timer = interval
    return 1
  },
})

export interface ChargeConfig extends CapabilityConfig {
  /** Seconds of holding for the longest throw. */
  seconds?: number
  /** Power of the short lob of the second button. */
  lob?: number
}

/** Power of a throw released at once. */
const MIN_CHARGE = 0.3

/**
 * Hold to wind up, release to throw: the longer the hold, the further. The
 * second button lobs short. The power, 0 to 1, stays in `state.power`.
 */
export const chargeTrigger = Object.freeze({
  fire(state: TriggerState, input: TriggerInput, config: ChargeConfig = {}) {
    const seconds = config.seconds ?? 1.2
    if (input.altPressed) {
      state.charge = undefined
      state.power = config.lob ?? 0.15
      return 1
    }
    if (input.pressed) state.charge = 0
    if (state.charge === undefined) return 0
    if (input.held) {
      state.charge = Math.min(1, state.charge + (input.dt ?? 0) / seconds)
      return 0
    }
    state.power = MIN_CHARGE + (1 - MIN_CHARGE) * state.charge
    state.charge = undefined
    return 1
  },
})

/** Both knife attacks: how many hits, how far apart, how hard. */
export const KNIFE = Object.freeze({
  /** Left button: a frenzy of overhand stabs, repeated while held. */
  stab: Object.freeze({ hits: 3, interval: 0.14, damage: 0.4 }),
  /** Right button: a burst of wild slashes, then a rest. */
  slash: Object.freeze({ hits: 4, interval: 0.09, damage: 0.6, rest: 1.8 }),
})

export const knifeTrigger = Object.freeze({
  fire(state: TriggerState, input: TriggerInput) {
    const dt = input.dt ?? 0
    state.timer = Math.max(0, (state.timer ?? 0) - dt)
    state.rest = Math.max(0, (state.rest ?? 0) - dt)
    if (!state.remaining) {
      if (input.altPressed && state.rest === 0) state.attack = 'slash'
      else if (input.pressed || input.held) state.attack = 'stab'
      else return 0
      state.remaining = KNIFE[state.attack].hits
      state.step = -1
      if (state.attack === 'slash') state.rest = KNIFE.slash.rest
    }
    if (state.timer > 0) return 0
    const attack = KNIFE[state.attack!]
    state.remaining -= 1
    state.step! += 1
    state.timer = attack.interval
    state.damageScale = attack.damage
    // The pace is this trigger's own, not the weapon's.
    state.cooldown = 0
    return 1
  },
})

/** Built-in trigger capabilities, keyed by capability id. */
export const BUILTIN_TRIGGERS = Object.freeze({
  tap: tapTrigger,
  automatic: automaticTrigger,
  burst: burstTrigger,
  charge: chargeTrigger,
  knife: knifeTrigger,
})
