import { describe, expect, it } from "vitest"
import { DAILY_SOFT_CAP, PRESTIGE_LEVELS, royCap, xpForLevel } from "@/game/data/progression"
import { WAVES } from "@/game/data/waves"
import { BOOSTS } from "@/data/boosts"
import { SHOT_FINISHES } from "@/data/shop/finishes"
import { skinKey } from "@/data/shop/skin-offers"
import { DIFFICULTIES } from "@/data/difficulties"
import { EXAMPLE_WAVE } from "@/data/quests"
import { BESTIARY, OWNED, PLAYER, QUEST_SERIES, RUN, SKIN_LOADOUT } from "@/data/player"

describe("the player of the page", () => {
  it("stands where the progression of the game puts a player of their level", () => {
    const { level, into, prestige } = PLAYER.standing
    expect(PRESTIGE_LEVELS).toBeGreaterThan(level)
    expect(PLAYER.standing).toEqual({ level, prestige, into, needed: xpForLevel(level + 1), ready: false })
    expect(PLAYER.royCap).toBe(royCap(level, prestige))
    expect(PLAYER.xpToday.softCap).toBe(DAILY_SOFT_CAP)
    expect(PLAYER.xpToday.earned).toBeLessThan(DAILY_SOFT_CAP)
  })

  it("runs a game the kingdom holds, a difficulty and weapons it knows", () => {
    expect(RUN.waveCount).toBe(WAVES.total)
    expect(RUN.wave).toBe(EXAMPLE_WAVE)
    expect(DIFFICULTIES[RUN.difficulty].level).toBeLessThanOrEqual(PLAYER.standing.level)
    expect(SKIN_LOADOUT.rifle).toBeDefined()
    expect(OWNED.skins).toContain(
      skinKey({ id: "rifle", model: "m4a1", name: "M4A1", type: "FUSIL D'ASSAUT" }, { id: "lion-royal", name: "Lion Royal", rarity: "legendary" }),
    )
  })

  it("met every zombie of the roster, and draws example quests the banks hold", () => {
    expect(BESTIARY.bestWave).toBe(WAVES.total)
    expect(Object.keys(BESTIARY.kills).length).toBeGreaterThanOrEqual(85)
    expect(QUEST_SERIES.slots).toHaveLength(4)
    expect(new Set(QUEST_SERIES.slots.map(({ id }) => id)).size).toBe(4)
    expect(QUEST_SERIES.slots.some(({ cadence }) => cadence === "weekly")).toBe(true)
    expect(BOOSTS["xp-60"].minutes).toBe(60)
    expect(SHOT_FINISHES.some(({ id }) => OWNED.finishes.includes(id))).toBe(true)
  })
})
