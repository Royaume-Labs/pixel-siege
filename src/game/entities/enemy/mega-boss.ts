import { MEGA_BOSS_TUNING } from '../../data/mega-bosses.ts'
import type { ActorDamageSource } from '../actor.ts'
import { Enemy, type EnemyOptions } from './enemy.ts'

/** A boss whose health bar is cut in stages. */
export interface StagedBoss extends Enemy {
  stage: number
  /** Remaining invulnerability, in seconds. */
  guardT: number
}

/** Payload of `boss-stage-changed`. */
export interface BossStageEvent {
  boss: StagedBoss
  stage: number
}

export const BOSS_STAGE_CHANGED = 'boss-stage-changed'

/**
 * A boss whose health bar is split in stages, each harder to empty than the
 * one before. A hit never carries over into the next stage.
 */
export class MegaBoss extends Enemy {
  declare stage: number
  /** Remaining invulnerability of a stage change, in seconds. */
  declare guardT: number
  /** Time before the next call for help, in seconds. */
  declare summonT: number

  constructor(options: EnemyOptions) {
    super(options)
    this.stage = 0
    this.guardT = 0
    this.summonT = MEGA_BOSS_TUNING.firstSummonDelay
  }

  override get movementScale() {
    return Math.max(MEGA_BOSS_TUNING.minMovementScale, super.movementScale)
  }

  override isImmune() {
    return this.guardT > 0 || super.isImmune()
  }

  override isAttacked(damage: number, source: ActorDamageSource = null) {
    const { stages } = MEGA_BOSS_TUNING
    const last = stages.length - 1
    const floor = (this.maxHp * (last - this.stage)) / stages.length
    const scaled = damage * stages[this.stage].damageTaken
    const applied = super.isAttacked(
      floor > 0 ? Math.min(scaled, this.hp - floor) : scaled,
      source,
    )
    if (applied > 0 && this.stage < last && this.hp <= floor + 1e-6) {
      this.#advance()
    }
    return applied
  }

  #advance() {
    const { stages, guardTime } = MEGA_BOSS_TUNING
    const before = stages[this.stage]
    const after = stages[++this.stage]
    this.speed *= after.speed / before.speed
    this.damage *= after.damage / before.damage
    this.guardT = guardTime
    this.summonT = 0
    const payload: BossStageEvent = { boss: this, stage: this.stage }
    this.events.emit(BOSS_STAGE_CHANGED, payload)
  }
}
