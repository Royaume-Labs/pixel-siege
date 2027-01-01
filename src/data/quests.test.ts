import { describe, expect, it } from "vitest"
import { QUEST_BANK, WEEKLY_BANK, QUEST_REWARDS, WEEKLY_REWARD } from "@/data/quests"

describe("the quest bank", () => {
  it("pays each daily quest what its tier says", () => {
    for (const quest of QUEST_BANK) {
      expect(quest.xp, quest.id).toBe(QUEST_REWARDS[quest.tier].xp)
      expect(quest.roy, quest.id).toBeLessThanOrEqual(QUEST_REWARDS[quest.tier].roy)
      expect(quest.goal, quest.id).toBeGreaterThan(0)
    }
  })

  it("keeps one weekly quest at the weekly reward", () => {
    expect(WEEKLY_BANK).toHaveLength(1)
    expect(WEEKLY_BANK[0]).toMatchObject({ cadence: "weekly", xp: WEEKLY_REWARD.xp, roy: WEEKLY_REWARD.roy })
  })

  it("names each quest once", () => {
    const ids = [...QUEST_BANK, ...WEEKLY_BANK].map((quest) => quest.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
