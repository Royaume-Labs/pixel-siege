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

/** Legacy `auto: false`: one shot per mouse press. */
export const tapTrigger = Object.freeze({
  fire(_state: {}, input: { pressed: any; held?: boolean; dt?: number }) {
    return input.pressed ? 1 : 0
  },
})

/** Legacy `auto: true` (and legacy melee): one shot while the trigger is held. */
export const automaticTrigger = Object.freeze({
  fire(_state: {}, input: { pressed?: boolean; held: any; dt?: number }) {
    return input.held ? 1 : 0
  },
})

/**
 * Burst trigger: a single press arms `config.count` shots spaced by
 * `config.interval` seconds. Demonstrates a stateful trigger capability.
 */
export const burstTrigger = Object.freeze({
  fire(state: { remaining?: any; timer?: any }, input: { pressed: any; held?: boolean; dt: any }, config = {}) {
    const count = config.count ?? 3
    const interval = config.interval ?? 0.08
    if (state.remaining === undefined) {
      state.remaining = 0
      state.timer = 0
    }
    if (input.pressed && state.remaining <= 0) {
      state.remaining = count
      state.timer = 0
    }
    if (state.remaining <= 0) return 0

    state.timer -= input.dt ?? 0
    if (state.timer > 0) return 0
    state.remaining -= 1
    state.timer = interval
    return 1
  },
})

/** Built-in trigger capabilities, keyed by capability id. */
export const BUILTIN_TRIGGERS = Object.freeze({
  tap: tapTrigger,
  automatic: automaticTrigger,
  burst: burstTrigger,
})
