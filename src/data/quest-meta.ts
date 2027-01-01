import { LEVEL_UNLOCKS, type FeatureId } from "@/game/data/progression"
import { TIER_NAMES } from "@/game/data/quests/wording"
import type { QuestTier } from "@/types/quests"

export interface QuestTierMeta {
  label: string
  tone: "success" | "info" | "siege" | "roy"
}

/** The tone a tier is drawn in: the interface's own, the game naming a tier alone. */
const TONE: Readonly<Record<QuestTier, QuestTierMeta["tone"]>> = { easy: "success", medium: "info", hard: "siege" }

const tier = (id: QuestTier): QuestTierMeta => ({ label: TIER_NAMES[id], tone: TONE[id] })

export const QUEST_TIERS: Readonly<Record<QuestTier, QuestTierMeta>> = { easy: tier("easy"), medium: tier("medium"), hard: tier("hard") }

export const WEEKLY_META: QuestTierMeta = { label: "Hebdomadaire", tone: "roy" }

/** The level that opens a feature: that of the row of the unlock table which opens it. */
const levelOf = (feature: FeatureId): number => LEVEL_UNLOCKS.find(({ features }) => features.includes(feature))?.level ?? 0

export const QUEST_UNLOCK_LEVEL = levelOf("daily-quests")
export const WEEKLY_UNLOCK_LEVEL = levelOf("weekly-quest")
