import { describe, expect, it } from "vitest"
import { QUESTS_BY_ID } from "@/game/data/quests/bank"
import { questGoal, questReward } from "@/game/data/quests/quests"
import { questLabel } from "@/game/data/quests/wording"
import { EXAMPLE_WAVE, QUEST_BANK, QUEST_REWARDS, WEEKLY_BANK, WEEKLY_REWARD } from "@/data/quests"

describe("the quest bank", () => {
  it("pays each daily quest what the game pays it, and asks of it what the game asks", () => {
    for (const quest of QUEST_BANK) {
      const model = QUESTS_BY_ID.get(quest.id)
      expect(model, quest.id).toBeDefined()
      if (!model) continue
      expect(quest.kind, quest.id).toBe(model.kind)
      expect(model.tiers, quest.id).toContain(quest.tier)
      expect(quest.xp, quest.id).toBe(QUEST_REWARDS[quest.tier].xp)
      expect(quest.roy, quest.id).toBeLessThanOrEqual(2 * QUEST_REWARDS[quest.tier].roy)
      expect({ xp: quest.xp, roy: quest.roy }, quest.id).toEqual(questReward(model, quest.tier))
      expect(quest.goal, quest.id).toBe(questGoal(model, quest.tier, EXAMPLE_WAVE))
      expect(quest.label, quest.id).toBe(questLabel(model, quest.goal))
      expect(quest.goal, quest.id).toBeGreaterThan(0)
    }
  })

  it("pays a tier at the face value the plan sets, whatever the quest", () => {
    expect(QUEST_REWARDS).toEqual({ easy: { xp: 150, roy: 100 }, medium: { xp: 400, roy: 250 }, hard: { xp: 800, roy: 500 } })
    expect(new Set(QUEST_BANK.map(({ kind }) => kind)).size).toBeGreaterThanOrEqual(4)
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
