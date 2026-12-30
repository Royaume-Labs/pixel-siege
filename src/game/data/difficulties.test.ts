import { describe, expect, it } from "vitest"
import { DIFFICULTIES, difficultyAbove } from "@/game/data/difficulties"
import { expectDeeplyFrozen } from "@/game/data/frozen.test-helper"
import { WEAPONS } from "@/game/data/weapons"

describe("DIFFICULTIES", () => {
  it("contains the four difficulties in order", () => {
    expect(Object.keys(DIFFICULTIES)).toEqual(["easy", "normal", "hard", "nightmare"])
  })

  it("knows the difficulty above each one, and none above the last", () => {
    expect((["easy", "normal", "hard"] as const).map((id) => difficultyAbove(id)?.id)).toEqual(["normal", "hard", "nightmare"])
    expect(difficultyAbove("nightmare")).toBeUndefined()
  })

  it("keeps the definitions unchanged", () => {
    expect(DIFFICULTIES).toMatchSnapshot()
  })

  it("gives each difficulty its own deployment weapons", () => {
    const loadouts = Object.values(DIFFICULTIES).map(({ start }) => start.join("+"))

    expect(new Set(loadouts).size).toBe(4)

    for (const difficulty of Object.values(DIFFICULTIES)) {
      expect(difficulty.start).toHaveLength(2)

      for (const id of difficulty.start) expect(WEAPONS.some((weapon) => weapon.id === id)).toBe(true)
    }
  })

  it("is deeply immutable", () => {
    expectDeeplyFrozen(DIFFICULTIES)

    expect(() => {
      DIFFICULTIES.easy.hp = 5
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      DIFFICULTIES.insane = DIFFICULTIES.easy
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      DIFFICULTIES.easy.start.push("axe")
    }).toThrow(TypeError)
  })
})
