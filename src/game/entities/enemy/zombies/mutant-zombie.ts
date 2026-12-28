import { Zombie } from "@/game/entities/enemy/zombies/zombie"

/** Wounded, it only throws the blows that shake the ground or launch. */
export class MutantZombie extends Zombie {
  protected override attacks() {
    const all = super.attacks()
    return this.hp > this.maxHp / 2 ? all : all.filter(({ launch }) => launch > 0)
  }
}
