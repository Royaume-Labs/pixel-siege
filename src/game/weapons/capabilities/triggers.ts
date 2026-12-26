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

import type { TriggerInput, TriggerState } from '../types.ts'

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
  knife: knifeTrigger,
})
