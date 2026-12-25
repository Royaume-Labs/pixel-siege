import type { ActorDamageSource } from '../../actor.ts'
import { Zombie } from './zombie.ts'

/** Share of the damage the plates let through. */
const PLATED = 0.65

/** Plated until half of its health is gone. */
export class ArmoredZombie extends Zombie {
  override isAttacked(damage: number, source: ActorDamageSource = null) {
    const plated = this.hp > this.maxHp / 2
    return super.isAttacked(plated ? damage * PLATED : damage, source)
  }
}
