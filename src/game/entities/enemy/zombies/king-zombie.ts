import { BOSS } from "@/game/data/boss"
import { blow, type ZombieAttack } from "@/game/data/zombies/zombie-spec"
import type { ActorDamageSource } from "@/game/entities/actor"
import { BOSS_STAGE_CHANGED, type BossStageEvent, type StagedBoss } from "@/game/entities/enemy/staged-boss"
import { SleepingBoss } from "@/game/entities/enemy/zombies/sleeping-boss"
import type { Row } from "@/game/net/world-delta"
import type { SavedEnemy } from "@/shared/types/saved-run"

/** A moment of the fight which is not a blow: no damage, no interruption. */
const scene = (clip: string, duration: number) =>
  blow(clip, duration, duration, {
    damage: 0,
    hits: [],
  })

const RISE = scene("intro_rise", 9)
const ENRAGE = scene("phase_enrage", 4.4)
const KNEEL = scene("stunned_kneel", 4.8)
const SUMMON = blow("summon_horde", 4, 3.1, {
  damage: 0,
  summons: { kind: "zombie-standard", count: 8 },
})

/**
 * The zombified king. His health is split in three stages, each harder to
 * empty than the one before; he learns more blows as he weakens.
 */
export class KingZombie extends SleepingBoss implements StagedBoss {
  stage = 0
  /** Remaining invulnerability of a rise or a stage change, in seconds. */
  guardT = 0
  #next: ZombieAttack | null = null
  #since = 0

  override wake() {
    if (!this.dormant) return

    this.guardT = RISE.duration
    this.play(RISE)
  }

  override isImmune() {
    return this.dormant || this.guardT > 0 || super.isImmune()
  }

  protected override takeHit(damage: number, source: ActorDamageSource = null) {
    const { stages, kneelShare } = BOSS
    const last = stages.length - 1
    const floor = (this.maxHp * (last - this.stage)) / stages.length
    const scaled = damage * stages[this.stage]!.damageTaken
    const applied = super.takeHit(floor > 0 ? Math.min(scaled, this.hp - floor) : scaled, source)
    this.#since += applied

    if (applied > 0 && this.stage < last && this.hp <= floor + 1e-6) {
      this.#advance()
    } else if (this.alive && this.#since >= this.maxHp * kneelShare) {
      this.#since = 0
      this.play(KNEEL)
    }

    return applied
  }

  protected override attacks() {
    return this.definition.attacks.slice(0, BOSS.stages[this.stage]!.blows)
  }

  override advanceAttack(dt: number) {
    this.guardT = Math.max(0, this.guardT - dt)
    const landed = super.advanceAttack(dt)

    if (!this.attack && this.#next) {
      this.play(this.#next)
      this.#next = null
    }

    return landed
  }

  override save(): SavedEnemy {
    return {
      ...super.save(),
      king: { stage: this.stage, guardT: Math.max(0, this.guardT), since: this.#since, next: this.#next?.clip ?? "" },
    }
  }

  override restore(saved: SavedEnemy) {
    super.restore(saved)

    const king = saved.king

    if (!king) return

    this.stage = king.stage
    this.guardT = king.guardT
    this.#since = king.since
    this.#next = king.next ? this.#scene(king.next) : null
  }

  protected override blowOf(clip: string) {
    return this.#scene(clip) ?? super.blowOf(clip)
  }

  /** His stage, and the guard a checkpoint kept: a snapshot of the host says nothing of it, the last one stands. */
  override follow(row: Row) {
    super.follow(row)

    this.stage = Number(row.stage) || 0
    if (row.guardT !== undefined) this.guardT = Number(row.guardT) || 0
  }

  /** A moment of the fight which is not a blow, by the clip that plays it. */
  #scene(clip: string): ZombieAttack | null {
    return [RISE, ENRAGE, KNEEL, SUMMON].find(({ clip: name }) => name === clip) ?? null
  }

  #advance() {
    const before = BOSS.stages[this.stage]!
    const after = BOSS.stages[++this.stage]!
    this.speed *= after.speed / before.speed
    this.damage *= after.damage / before.damage
    this.#since = 0
    this.guardT = ENRAGE.duration + SUMMON.duration
    this.play(ENRAGE)
    this.#next = SUMMON
    const payload: BossStageEvent = { boss: this, stage: this.stage }
    this.events.emit(BOSS_STAGE_CHANGED, payload)
  }
}
