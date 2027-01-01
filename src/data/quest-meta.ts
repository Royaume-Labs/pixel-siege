import type { QuestTier } from "@/types/quests"

export interface QuestTierMeta {
  label: string
  tone: "success" | "info" | "siege" | "roy"
}

export const QUEST_TIERS: Readonly<Record<QuestTier, QuestTierMeta>> = {
  easy: { label: "Facile", tone: "success" },
  medium: { label: "Moyenne", tone: "info" },
  hard: { label: "Difficile", tone: "siege" },
}

export const WEEKLY_META: QuestTierMeta = { label: "Hebdomadaire", tone: "roy" }

export const QUEST_UNLOCK_LEVEL = 1
export const WEEKLY_UNLOCK_LEVEL = 25
