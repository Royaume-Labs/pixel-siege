import type { Enemy } from '@/game/entities/enemy/enemy'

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
