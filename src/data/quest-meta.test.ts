import { describe, expect, it } from "vitest"
import { LEVEL_UNLOCKS, type FeatureId } from "@/game/data/progression"
import { TIER_NAMES } from "@/game/data/quests/wording"
import { QUEST_TIERS, QUEST_UNLOCK_LEVEL, WEEKLY_META, WEEKLY_UNLOCK_LEVEL } from "@/data/quest-meta"

const levelOf = (feature: FeatureId) => LEVEL_UNLOCKS.find(({ features }) => features.includes(feature))?.level

describe("the tiers of the quests", () => {
  it("are named as the game names them", () => {
    expect(Object.keys(QUEST_TIERS)).toEqual(Object.keys(TIER_NAMES))
    for (const [tier, { label }] of Object.entries(QUEST_TIERS)) expect(label, tier).toBe(Object.entries(TIER_NAMES).find(([key]) => key === tier)?.[1])
    expect(WEEKLY_META.label).toBe("Hebdomadaire")
  })

  it("open the daily quests and the weekly one where the unlock table opens them", () => {
    expect(QUEST_UNLOCK_LEVEL).toBe(levelOf("daily-quests"))
    expect(WEEKLY_UNLOCK_LEVEL).toBe(levelOf("weekly-quest"))
    expect([QUEST_UNLOCK_LEVEL, WEEKLY_UNLOCK_LEVEL]).toEqual([1, 25])
  })
})
