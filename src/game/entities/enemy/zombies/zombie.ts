import type { ZombieAttack, ZombieSpec } from '../../../data/zombies/index.ts'
import { MAX_HIT_SHARE } from '../../../data/zombies/spawn-rules.ts'
import type { ActorDamageSource } from '../../actor.ts'
import { Enemy, type EnemyOptions } from '../enemy.ts'

/**
 * A zombie picks one of its blows and plays it through: the damage lands in
 * the middle of the swing, not when it starts. Each kind has its own class.
 */
export abstract class Zombie extends Enemy {
  declare definition: ZombieSpec
  /** Blow under way, `null` between two. */
  attack: ZombieAttack | null = null
  /** Counts the blows started, so that a view or a guest sees each one. */
  attackSeq = 0
  attackName = ''
  #elapsed = 0

  constructor(options: EnemyOptions) {
    super(options)
  }

  /** Nothing a player does drops a zombie in one hit. */
  override isAttacked(damage: number, source: ActorDamageSource = null) {
    return super.isAttacked(
      source ? Math.min(damage, this.maxHp * MAX_HIT_SHARE) : damage,
      source,
    )
  }

  /** Blows it may throw now. */
  protected attacks(): readonly ZombieAttack[] {
    return this.definition.attacks
  }

  /** Blows that cover `gap` metres beyond the melee reach. */
  attacksAt(gap: number): readonly ZombieAttack[] {
    return this.attacks().filter(({ reach }) => reach >= gap)
  }

  startAttack(random: () => number, attacks = this.attacks()) {
    let draw =
      random() * attacks.reduce((sum, attack) => sum + attack.weight, 0)
    this.attack =
      attacks.find((attack) => (draw -= attack.weight) < 0) ?? attacks[0]!
    this.attackName = this.attack.clip
    this.attackSeq += 1
    this.#elapsed = 0
    return this.attack
  }

  /** The blow that lands during this step, if any. */
  advanceAttack(dt: number) {
    const attack = this.attack
    if (!attack) return null
    const before = this.#elapsed
    this.#elapsed += dt
    if (this.#elapsed >= attack.duration) this.attack = null
    return before < attack.hitAt && this.#elapsed >= attack.hitAt
      ? attack
      : null
  }
}
