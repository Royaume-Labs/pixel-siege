import { describe, expect, it } from "vitest"
import { PRESTIGE_LEVELS, addXp, levelCost, levelShare, xpForLevel } from "@/lib/progression"

describe("the standing of a player", () => {
  it("costs five hundred then two hundred more each level", () => {
    expect(xpForLevel(1)).toBe(500)
    expect(xpForLevel(2)).toBe(700)
    expect(levelCost(27)).toBe(5900)
    expect(levelCost(PRESTIGE_LEVELS)).toBe(0)
  })

  it("stays in its level under the price of the next one", () => {
    const next = addXp({ level: 27, prestige: 0, into: 1240 }, 4000)
    expect(next).toMatchObject({ level: 27, into: 5240, needed: 5900, ready: false })
    expect(levelShare(next)).toBeCloseTo(5240 / 5900, 5)
  })

  it("passes a level and keeps what is left", () => {
    const next = addXp({ level: 27, prestige: 0, into: 5240 }, 800)
    expect(next).toMatchObject({ level: 28, into: 140, needed: 6100 })
  })

  it("rests at the last level until a prestige", () => {
    const last = PRESTIGE_LEVELS - 1
    const next = addXp({ level: last, prestige: 0, into: 0 }, xpForLevel(PRESTIGE_LEVELS) + 999)
    expect(next.level).toBe(PRESTIGE_LEVELS)
    expect(next.ready).toBe(true)
    expect(next.needed).toBe(0)
    expect(levelShare(next)).toBe(1)
  })
})
