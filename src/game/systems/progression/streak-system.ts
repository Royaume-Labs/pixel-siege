/*
 * Kills made without being hit, and the single-use weapons they earn.
 */
import {
  STREAK_LEVELS,
  VISION_SECONDS,
  type StreakCharge,
} from '../../data/strikes.ts'

export class StreakSystem {
  count = 0
  /** Earned and not used yet, lowest level first. */
  charges: StreakCharge[] = []
  visionLeft = 0
  /** Kills of the run already counted. */
  #seen = 0

  /**
   * @param kills Kills of the run so far.
   * @returns The weapons earned since the last call.
   */
  update(dt: number, kills: number): StreakCharge[] {
    this.visionLeft = Math.max(0, this.visionLeft - dt)
    const before = this.count
    this.count += Math.max(0, kills - this.#seen)
    this.#seen = kills
    const earned = STREAK_LEVELS.filter(
      (level) =>
        before < level.kills &&
        this.count >= level.kills &&
        !this.charges.includes(level.charge),
    ).map((level) => level.charge)
    this.charges.push(...earned)
    return earned
  }

  /** Leave these kills out, those of a strike for one. */
  skip(kills: number) {
    this.#seen = kills
  }

  /** Being hit ends the streak; what it earned stays. */
  hit() {
    this.count = 0
  }

  /** Kills the next weapon asks for, `null` past the last one. */
  get next(): number | null {
    return (
      STREAK_LEVELS.find((level) => level.kills > this.count)?.kills ?? null
    )
  }

  /** The best charge in hand, the one the key spends. */
  get ready(): StreakCharge | null {
    for (let i = STREAK_LEVELS.length - 1; i >= 0; i--) {
      if (this.charges.includes(STREAK_LEVELS[i].charge)) {
        return STREAK_LEVELS[i].charge
      }
    }
    return null
  }

  use(): StreakCharge | null {
    const charge = this.ready
    if (!charge) return null
    this.charges.splice(this.charges.indexOf(charge), 1)
    if (charge === 'vision') this.visionLeft = VISION_SECONDS
    return charge
  }
}
