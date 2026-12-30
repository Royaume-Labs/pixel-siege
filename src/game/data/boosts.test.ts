import { describe, expect, it } from "vitest"
import { BOOSTS, boostOf } from "@/game/data/boosts"
import { expectDeeplyFrozen } from "@/game/data/frozen.test-helper"

describe("XP boosts", () => {
  it("sells three boosts, each doubling the XP, dearer as they run longer", () => {
    expect(Object.values(BOOSTS).map(({ id, name, minutes, price, multiplier }) => [id, name, minutes, price, multiplier])).toEqual([
      ["xp-30", "BOOST XP 30 MIN", 30, 200, 2],
      ["xp-60", "BOOST XP 1 H", 60, 350, 2],
      ["xp-180", "BOOST XP 3 H", 180, 900, 2],
    ])

    for (const [id, boost] of Object.entries(BOOSTS)) expect(boost.id).toBe(id)

    expectDeeplyFrozen(BOOSTS)
  })

  it("finds a boost by its id, and nothing by another name", () => {
    expect(boostOf("xp-60")).toBe(BOOSTS["xp-60"])

    for (const boost of Object.values(BOOSTS)) expect(boostOf(boost.id)).toBe(boost)

    expect(boostOf("xp-600")).toBeUndefined()
    expect(boostOf("")).toBeUndefined()
    expect(boostOf("constructor")).toBeUndefined()
  })
})
