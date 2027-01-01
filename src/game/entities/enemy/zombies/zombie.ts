import type { ZombieAttack, ZombieSpec } from "@/game/data/zombies/index"
import { MAX_HIT_SHARE } from "@/game/data/zombies/spawn-rules"
import type { ActorDamageSource } from "@/game/entities/actor"
import { Enemy } from "@/game/entities/enemy/enemy"
import type { Row } from "@/game/net/world-delta"
import type { SavedEnemy } from "@/shared/types/saved-run"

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
  attackName = ""
  #elapsed = 0

  /** Most of its health one weapon hit takes from a zombie, whoever counts the hit. */
  maxHit() {
    return this.maxHp * MAX_HIT_SHARE
  }

  /** Nothing a player does drops a zombie in one hit. */
  protected override takeHit(damage: number, source: ActorDamageSource = null) {
    return super.takeHit(source ? Math.min(damage, this.maxHit()) : damage, source)
  }

  /** Asleep until a player comes near: only bosses are. */
  get dormant() {
    return false
  }

  /** Get up. A boss asleep on its seat rises as its own; a zombie was never asleep. */
  wake() {}

  /** Planted: neither walks nor turns. */
  get rooted() {
    return this.attack !== null
  }

  /** Seconds into the blow under way. */
  get elapsed() {
    return this.#elapsed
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
    let draw = random() * attacks.reduce((sum, attack) => sum + attack.weight, 0)
    return this.play(attacks.find((attack) => (draw -= attack.weight) < 0) ?? attacks[0]!)
  }

  /** Start this very blow, over whatever it was doing. */
  protected play(attack: ZombieAttack) {
    this.attack = attack
    this.attackName = attack.clip
    this.attackSeq += 1
    this.#elapsed = 0
    return attack
  }

  /** The blow that lands during this step, if any. */
  advanceAttack(dt: number) {
    const attack = this.attack

    if (!attack) return null

    const before = this.#elapsed
    this.#elapsed += dt
    if (this.#elapsed >= attack.duration) this.attack = null
    const hits = attack.hits ?? [attack.hitAt]
    return hits.some((at) => before < at && this.#elapsed >= at) ? attack : null
  }

  override save(): SavedEnemy {
    return {
      ...super.save(),
      seq: this.attackSeq,
      ...(this.attack && {
        blow: { clip: this.attack.clip, elapsed: this.#elapsed },
      }),
    }
  }

  override restore(saved: SavedEnemy) {
    super.restore(saved)
    this.attackSeq = saved.seq
    this.attack = null
    this.attackName = ""
    this.#elapsed = 0

    const { blow } = saved
    const attack = blow && this.blowOf(blow.clip)

    if (!blow || !attack) return

    // Played from where it was, not from its start: the blows to come still count it.
    this.attack = attack
    this.attackName = attack.clip
    this.#elapsed = blow.elapsed
  }

  /** The blow named `clip`, among those this zombie plays now; `null` when it is none of theirs. */
  protected blowOf(clip: string): ZombieAttack | null {
    return this.attacks().find(({ clip: name }) => name === clip) ?? null
  }

  /** Blows started so far, and the one under way by its name: a boss at none is still asleep. */
  override follow(row: Row) {
    super.follow(row)

    this.attackSeq = Number(row.attackSeq) || 0
    this.attackName = String(row.attackName ?? "")
  }
}
