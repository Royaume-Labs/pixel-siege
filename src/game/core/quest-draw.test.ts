import { describe, expect, it } from "vitest"
import { drawQuests, QUEST_MEMORY_DAYS } from "@/game/core/quest-draw"
import { QUEST_BANK } from "@/game/data/quests/bank"
import { QUEST_TIERS, type Quest, type QuestTier } from "@/game/data/quests/quests"

const PLAYER = "discord:42"
const TIERS: readonly QuestTier[] = ["easy", "medium", "hard"]
const everything = () => true

const draw = (over: Partial<Parameters<typeof drawQuests>[0]> = {}) =>
  drawQuests({ player: PLAYER, day: "2026-12-30", series: 0, tiers: TIERS, canOffer: everything, recent: new Set(), ...over })

describe("the draw of a series", () => {
  it("gives the same quests to the same player, the same day, as long as the series lives", { timeout: 120_000 }, () => {
    const first = draw()
    const again = draw()

    expect(again.map(({ quest }) => quest.id)).toEqual(first.map(({ quest }) => quest.id))
    expect(again.map(({ tier }) => tier)).toEqual(TIERS)
    // Another day, or the series after, is another draw.
    expect(draw({ day: "2026-12-31" }).map(({ quest }) => quest.id)).not.toEqual(first.map(({ quest }) => quest.id))
    expect(draw({ series: 1 }).map(({ quest }) => quest.id)).not.toEqual(first.map(({ quest }) => quest.id))
    expect(draw({ player: "discord:43" }).map(({ quest }) => quest.id)).not.toEqual(first.map(({ quest }) => quest.id))
  })

  it("never repeats a quest, nor a kind, in one draw", { timeout: 60_000 }, () => {
    for (let series = 0; series < 60; series++) {
      const drawn = draw({ series })

      expect(new Set(drawn.map(({ quest }) => quest.id)).size, `series ${series}`).toBe(drawn.length)
      expect(new Set(drawn.map(({ quest }) => quest.kind)).size, `series ${series}`).toBe(drawn.length)
      for (const { quest, tier } of drawn) expect(quest.tiers, quest.id).toContain(tier)
    }
  })

  it("holds a fourth slot at a kind of its own", { timeout: 120_000 }, () => {
    const four = draw({
      tiers: [...TIERS, "hard"],
    })

    expect(four).toHaveLength(4)
    expect(new Set(four.map(({ quest }) => quest.kind)).size).toBe(4)
    expect(new Set(four.map(({ quest }) => quest.id)).size).toBe(4)
  })

  it("asks only for what the player holds", { timeout: 120_000 }, () => {
    const smg = (quest: Quest) => quest.weapon === "smg" || quest.family === "smg"
    const drawn = draw({ canOffer: smg })

    expect(drawn).toHaveLength(TIERS.length)
    for (const { quest } of drawn) expect(smg(quest), quest.id).toBe(true)
  })

  it("turns away from the quests of the last thirty days", { timeout: 120_000 }, () => {
    const recent = new Set(QUEST_BANK.map(({ id }) => id).slice(0, 5000))

    for (let series = 0; series < 50; series++) for (const { quest } of draw({ series, recent })) expect(recent.has(quest.id), quest.id).toBe(false)

    expect(QUEST_MEMORY_DAYS).toBe(30)
  })

  it("lets a quest come back once its thirty days are over", { timeout: 60_000 }, () => {
    const id = draw()[0]!.quest.id
    const allButIt = new Set(QUEST_BANK.map(({ id: of }) => of).filter((of) => of !== id))
    const back = new Set<string>()

    for (let series = 0; series < 20; series++) for (const { quest } of draw({ series, recent: allButIt })) back.add(quest.id)

    expect(back.has(id)).toBe(true)
    expect(QUEST_MEMORY_DAYS).toBe(30)
  })

  it("keeps drawing distinct quests when one kind is all the player can be offered, and from the bank when nothing is", { timeout: 120_000 }, () => {
    const killsOnly = (quest: Quest) => quest.kind === "kills"
    const oneKind = draw({ canOffer: killsOnly })

    expect(oneKind.map(({ quest }) => quest.kind)).toEqual(["kills", "kills", "kills"])
    expect(new Set(oneKind.map(({ quest }) => quest.id)).size).toBe(3)

    const nothing = draw({
      canOffer: () => false,
    })

    expect(nothing).toHaveLength(QUEST_TIERS.length)
    expect(new Set(nothing.map(({ quest }) => quest.id)).size).toBe(QUEST_TIERS.length)
    for (const { quest } of nothing) expect(QUEST_BANK).toContain(quest)
  })
})
