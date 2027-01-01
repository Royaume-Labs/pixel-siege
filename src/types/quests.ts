export type QuestTier = "easy" | "medium" | "hard"
export type QuestCadence = "daily" | "weekly"
export type QuestKind = "kills" | "critical-kills" | "wave-family" | "wave-tuned" | "tune-level"

export interface QuestDefinition {
  id: string
  kind: QuestKind
  cadence: QuestCadence
  tier: QuestTier
  label: string
  goal: number
  xp: number
  roy: number
}

export interface QuestSlot extends QuestDefinition {
  progress: number
  claimed: boolean
}

export interface QuestSeries {
  drawnAt: number
  endsAt: number
  slots: readonly QuestSlot[]
}
