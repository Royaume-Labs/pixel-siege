import { BOSS } from "@/game/data/boss"
import { blow } from "@/game/data/zombies/zombie-spec"
import { SleepingBoss } from "@/game/entities/enemy/zombies/sleeping-boss"
import type { SavedEnemy } from "@/shared/types/saved-run"

const RISE = blow("intro_rise", 5, 5, {
  damage: 0,
  hits: [],
})

/** The pet of the king: it gets up a moment after its master. */
export class TigerZombie extends SleepingBoss {
  /** Seconds left before it gets up, once woken. */
  #delay: number | null = null

  override wake() {
    if (this.dormant) this.#delay ??= BOSS.tigerDelay
  }

  override isImmune() {
    return this.dormant || this.attack === RISE || super.isImmune()
  }

  override advanceAttack(dt: number) {
    if (this.dormant && this.#delay !== null) {
      this.#delay -= dt
      if (this.#delay <= 0) this.play(RISE)
    }

    return super.advanceAttack(dt)
  }

  override save(): SavedEnemy {
    return { ...super.save(), delay: this.#delay }
  }

  override restore(saved: SavedEnemy) {
    super.restore(saved)
    this.#delay = saved.delay ?? null
  }
}
