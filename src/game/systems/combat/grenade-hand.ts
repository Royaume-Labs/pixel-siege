/*
 * The grenade carried in the hand: taken out, its pin pulled while the trigger
 * is held, thrown when it is let go.
 */

export type GrenadePhase = "held" | "aiming" | "thrown"

/** Seconds to pull the pin; a shorter click still pulls it first. */
export const PIN_SECONDS = 0.5
/** Seconds of the throw, and how far in the grenade leaves the hand. */
export const THROW_SECONDS = 0.5
export const RELEASE_SECONDS = 0.16

export class GrenadeHand {
  phase: GrenadePhase | null = null
  #time = 0
  #released = false

  /** The grenade key: take it out, or put it away. */
  toggle(carried: number) {
    if (this.phase === "thrown") return

    if (this.phase) this.stow()
    else if (carried > 0) this.#enter("held")
  }

  stow() {
    this.phase = null
  }

  /** Returns `true` on the frame the grenade leaves the hand. */
  update(
    dt: number,
    trigger: {
      pressed: boolean
      held: boolean
    },
  ): boolean {
    this.#time += dt

    if (this.phase === "held") {
      if (trigger.pressed) this.#enter("aiming")
      return false
    }
    if (this.phase === "aiming") {
      if (!trigger.held && this.#time >= PIN_SECONDS) this.#enter("thrown")
      return false
    }
    if (this.phase !== "thrown") return false

    if (this.#time >= THROW_SECONDS) this.phase = null
    if (this.#released || this.#time < RELEASE_SECONDS) return false

    this.#released = true
    return true
  }

  #enter(phase: GrenadePhase) {
    this.phase = phase
    this.#time = 0
    this.#released = false
  }
}
