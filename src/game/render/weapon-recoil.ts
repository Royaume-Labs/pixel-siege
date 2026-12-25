/*
 * Kick of a held weapon: it snaps back in a few frames and eases home. Each
 * shot adds to what is left of the last one, up to a ceiling.
 */
import type { KickLook } from '../data/shot-effects.ts'

/** How fast the weapon reaches its kick, and how fast it comes home. */
const SNAP_RATE = 45
const RETURN_RATE = 13
/** A burst never pushes further than this many single kicks. */
const STACK_LIMIT = 1.8
/** Down the sights the weapon stays on the eye: a short push, barely a climb. */
const AIMED_BACK = 0.3
const AIMED_RISE = 0.1
/** Seconds the bolt takes to go back and forth. */
const BOLT_SECONDS = 0.075

export class WeaponRecoil {
  /** Metres back, radians up and radians sideways, this frame. */
  back = 0
  rise = 0
  roll = 0
  /** Metres the bolt is pulled, this frame. */
  bolt = 0
  #goal = { back: 0, rise: 0, roll: 0 }
  #boltTravel = 0
  #boltTime = BOLT_SECONDS

  kick(look: KickLook, aimed: boolean, side = Math.random() - 0.5) {
    const back = look.back * (aimed ? AIMED_BACK : 1)
    const rise = look.rise * (aimed ? AIMED_RISE : 1)
    const goal = this.#goal
    goal.back = Math.min(goal.back + back, back * STACK_LIMIT)
    goal.rise = Math.min(goal.rise + rise, rise * STACK_LIMIT)
    goal.roll = aimed ? 0 : side * look.rise
    this.#boltTravel = look.bolt
    this.#boltTime = 0
  }

  update(dt: number) {
    const goal = this.#goal
    const snap = Math.min(1, dt * SNAP_RATE)
    const home = Math.exp(-dt * RETURN_RATE)
    this.back += (goal.back - this.back) * snap
    this.rise += (goal.rise - this.rise) * snap
    this.roll += (goal.roll - this.roll) * snap
    goal.back *= home
    goal.rise *= home
    goal.roll *= home
    const phase = Math.min(1, this.#boltTime / BOLT_SECONDS)
    this.bolt = this.#boltTravel * Math.sin(Math.PI * Math.min(1, phase + 0.35))
    if (phase >= 1) this.bolt = 0
    this.#boltTime += dt
  }
}
