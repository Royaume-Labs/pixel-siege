/* The daily quests of a player, as the server answers them: the browser only shows what is counted. */

export type QuestTier = "easy" | "medium" | "hard"

export const QUEST_TIERS: readonly QuestTier[] = ["easy", "medium", "hard"]

export type QuestKind = "kills" | "critical-kills" | "wave-family" | "wave-tuned" | "tune-level"

/** A quest drawn to a player, as it stands. */
export interface QuestSlot {
  id: string
  kind: QuestKind
  tier: QuestTier
  /** What the player reads: what to do and how many times. */
  label: string
  progress: number
  goal: number
  xp: number
  roy: number
  /** The goal is reached; the reward waits to be taken. */
  done: boolean
  /** The reward was taken. */
  claimed: boolean
}

/** What `GET /api/profile/quests` answers. */
export interface QuestsAnswer {
  /** False under the level that opens the quests. */
  open: boolean
  /** The level that opens the quests. */
  opensAt: number
  /** 0 for the first series of a day, one more each time a series is over. */
  series: number
  /** When the series was drawn, and when it gives way to another; `null` before the first one. */
  drawnAt: number | null
  endsAt: number | null
  slots: QuestSlot[]
}

/** What `POST /api/profile/quests/claim` answers: the reward taken, the standing it gives. */
export interface QuestClaim {
  slot: QuestSlot
  xp: number
  /** The ROY paid: 0 where ROY is not set up, or under a cap that is full. */
  roy: number
  balance: number | null
  standing: {
    level: number
    prestige: number
    into: number
    needed: number
    ready: boolean
  }
  /** The levels the reward passed, in order. */
  levelUps: number[]
}
