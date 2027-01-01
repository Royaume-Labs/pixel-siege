/*
 * The last zombies of a wave, when the squad cannot find them: after a while
 * they are shown through the walls, more and more, until the wave is over.
 */
import type { Game } from "@/game/core/game"
import { isKingWave } from "@/game/data/boss"
import type { Enemy } from "@/game/entities/enemy/enemy"

/** Zombies left, at most, for the hunt to show them. */
export const HUNT_MAX = 5
/** Seconds the squad is left to look by itself once so few remain. */
export const HUNT_GRACE = 20
/** Seconds over which the mark goes from faint to plain. */
export const HUNT_RAMP = 40

export class Hunt {
  /** How plainly the last zombies are shown, from 0 (not at all) to 1. */
  glow = 0
  #left = 0
  readonly #game: Game

  constructor(game: Game) {
    this.#game = game
  }

  reset() {
    this.glow = 0
    this.#left = 0
  }

  update(dt: number) {
    const { progression, enemySystem } = this.#game

    if (!progression || !enemySystem) return

    // Everything came up, a handful is left, and it is not the king: the hunt begins.
    const hunting = progression.phase === "fighting" && !isKingWave(progression.wave) && progression.pending === 0 && this.#handful(enemySystem.enemies)

    if (!hunting) {
      if (this.glow > 0 || this.#left > 0) this.reset()
      return
    }

    this.#left += dt

    const glow = Math.max(0, Math.min(1, (this.#left - HUNT_GRACE) / HUNT_RAMP))

    if (glow !== this.glow) this.glow = glow
  }

  /** Whether from one to `HUNT_MAX` zombies stand. Counted in place every frame: a list of them would be garbage. */
  #handful(enemies: readonly Enemy[]) {
    let left = 0

    for (let i = 0; i < enemies.length; i++) {
      if (enemies[i]!.alive && ++left > HUNT_MAX) return false
    }

    return left > 0
  }
}
