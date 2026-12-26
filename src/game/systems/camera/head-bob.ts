/**
 * The head moving with the steps: down and up once per step, from side to side
 * once per two steps, with a slight roll. It only moves the picture.
 */
export const HEAD_BOB = Object.freeze({
  /** Metres covered by one step. */
  stride: 2.2,
  /** Metres at walking speed; faster steps move the head more. */
  lift: 0.055,
  sway: 0.035,
  /** Radians of roll at walking speed. */
  roll: 0.006,
  /** Largest share of the walking movement, when running. */
  maxStrength: 1.6,
  /** How fast it starts and settles. */
  rate: 8,
})

export class HeadBob {
  declare phase: number
  declare strength: number
  /** Offsets to apply: along the player's right, upwards, and as a roll. */
  declare side: number
  declare lift: number
  declare roll: number

  constructor() {
    this.reset()
  }

  reset() {
    this.phase = 0
    this.strength = 0
    this.side = 0
    this.lift = 0
    this.roll = 0
  }

  /**
   * @param dt Frame delta in seconds.
   * @param speed Speed of the feet on the ground, 0 when they are off it.
   * @param walkSpeed Speed the amplitudes are given for.
   */
  update(dt: number, speed: number, walkSpeed: number) {
    const target = Math.min(HEAD_BOB.maxStrength, speed / walkSpeed)
    this.strength += (target - this.strength) * Math.min(1, dt * HEAD_BOB.rate)
    this.phase =
      (this.phase + (speed * dt * Math.PI) / HEAD_BOB.stride) % (Math.PI * 2)
    const swing = Math.sin(this.phase)
    this.side = swing * HEAD_BOB.sway * this.strength
    this.lift = (Math.abs(swing) - 0.5) * HEAD_BOB.lift * this.strength
    this.roll = swing * HEAD_BOB.roll * this.strength
  }
}
