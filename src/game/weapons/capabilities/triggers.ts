/**
 * Built-in trigger capabilities.
 *
 * Contract (`CAPABILITY_KINDS.TRIGGER`):
 * `fire(state, input, config) => number of shots requested this frame`.
 * `state` is the per-instance `runtime.triggerState` object, `input` is
 * `{ pressed, held, dt }` and `config` is the trigger descriptor of the
 * weapon definition (minus its `type`). Returning 0 fires nothing; returning
 * `n` asks the combat system to try firing `n` times, gated by the weapon
 * cooldown exactly like the `tryFire()`.
 */

import type { CapabilityDescriptor, TriggerInput, TriggerState } from "@/game/weapons/types"

/** One shot per press. */
export const tapTrigger = Object.freeze({
  fire(_state: TriggerState, input: TriggerInput) {
    return input.pressed ? 1 : 0
  },
})

/** One shot after the other while the trigger is held. */
export const automaticTrigger = Object.freeze({
  fire(_state: TriggerState, input: TriggerInput) {
    return input.held ? 1 : 0
  },
})

/**
 * Bursts of `count` shots a press, each asked for at the weapon's cadence:
 * the burst spends itself as the shots go, counted on the weapon, and ends
 * as soon as the trigger is let go. Once spent, `reset` seconds pass before
 * another press starts one.
 */
export const burstTrigger = Object.freeze({
  fire(state: TriggerState, input: TriggerInput, config: CapabilityDescriptor) {
    const dt = input.dt ?? 0
    state.rest = Math.max(0, (state.rest ?? 0) - dt)

    // A shot went since the last frame: one less to ask for in the burst under way; spent, the rest begins.
    if (state.burstLeft && state.burstFired !== state.shots) {
      state.burstFired = state.shots
      state.burstLeft -= 1
      if (!state.burstLeft) state.rest = Number(config.reset ?? 0.2)
    }

    if (!input.held) state.burstLeft = 0
    if (state.burstLeft) return 1
    if (!input.pressed || state.rest > 0) return 0

    state.burstLeft = Number(config.count ?? 3)
    state.burstFired = state.shots ?? 0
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
      if (input.altPressed && state.rest === 0) state.attack = "slash"
      else if (input.pressed || input.held) state.attack = "stab"
      else return 0
      state.remaining = KNIFE[state.attack].hits
      state.step = -1
      if (state.attack === "slash") state.rest = KNIFE.slash.rest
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
export const BUILTIN_TRIGGERS = Object.freeze({ tap: tapTrigger, automatic: automaticTrigger, knife: knifeTrigger, burst: burstTrigger })
