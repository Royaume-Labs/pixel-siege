import type { Enemy } from "@/game/entities/enemy/enemy"

/** A boss whose health bar is cut in stages. */
export interface StagedBoss extends Enemy {
  stage: number
  /** Remaining invulnerability, in seconds. */
  guardT: number
}

/** Whether a zombie is a boss in stages, by what it carries: the king alone is. */
export const isStagedBoss = (enemy: Enemy): enemy is StagedBoss => "stage" in enemy && "guardT" in enemy

/** Payload of `boss-stage-changed`. */
export interface BossStageEvent {
  boss: StagedBoss
  stage: number
}

export const BOSS_STAGE_CHANGED = "boss-stage-changed"
