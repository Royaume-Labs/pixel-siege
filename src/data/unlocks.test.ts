import { describe, expect, it } from "vitest"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { LEVEL_UNLOCKS, PRESTIGE_LEVELS } from "@/game/data/progression"
import { TUNES } from "@/game/data/stations"
import { SLOT_LEVELS } from "@/data/classes"
import { UNLOCKS, nextUnlock } from "@/data/unlocks"

const sentence = (shouted: string) => shouted.charAt(0) + shouted.slice(1).toLocaleLowerCase("fr")

const named = (level: number, kind: string) => UNLOCKS.filter((unlock) => unlock.level === level && unlock.kind === kind).map(({ name }) => name)

describe("the unlocks", () => {
  it("name, at its level, every weapon, characteristic and difficulty the unlock table opens", () => {
    for (const row of LEVEL_UNLOCKS) {
      const level = String(row.level)
      expect(named(row.level, "weapon"), level).toEqual(row.weapons.map((id) => KINGDOM_ARMS[id]?.name ?? id))
      expect(named(row.level, "tune"), level).toEqual(row.tunes.map((stat) => sentence(TUNES[stat].name)))
      expect(named(row.level, "difficulty"), level).toEqual(row.difficulties.map((id) => sentence(DIFFICULTIES[id].label)))
    }
    expect(named(19, "tune")).toEqual(["Perçant"])
    expect(named(20, "difficulty")).toEqual(["Cauchemar"])
  })

  it("open the slots of class where the game does, and the prestige at the last level", () => {
    expect(SLOT_LEVELS).toEqual([0, 10, 20])
    expect(named(10, "class")).toEqual(["2ᵉ classe"])
    expect(named(20, "class")).toEqual(["3ᵉ classe"])
    expect(UNLOCKS.filter(({ level }) => level === PRESTIGE_LEVELS)).toHaveLength(1)
    expect(UNLOCKS.find(({ level }) => level === PRESTIGE_LEVELS)).toEqual({ level: PRESTIGE_LEVELS, kind: "feature", name: "Prestige" })
  })

  it("lead the player of the page to the next level that opens something", () => {
    const levels = UNLOCKS.map(({ level }) => level)
    expect(levels).toEqual([...levels].sort((one, other) => one - other))
    expect(nextUnlock(27)).toEqual({ level: 28, kind: "weapon", name: "RPG-7" })
    expect(nextUnlock(3)?.level).toBe(4)
    expect(nextUnlock(PRESTIGE_LEVELS)).toBeUndefined()
  })
})
