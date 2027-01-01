import type { ZombieAttack } from "@/game/data/zombies/index"
import { Zombie } from "@/game/entities/enemy/zombies/zombie"

/**
 * A boss asleep on the seat the king's wave set it on: until a player wakes
 * it, it cannot be hurt, keeps the pose it was placed in and throws no blow.
 */
export abstract class SleepingBoss extends Zombie {
  override get dormant() {
    return this.attackSeq === 0
  }

  override get rooted() {
    return this.dormant || super.rooted
  }

  override attacksAt(gap: number): readonly ZombieAttack[] {
    return this.dormant ? [] : super.attacksAt(gap)
  }
}
