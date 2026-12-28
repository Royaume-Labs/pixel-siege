import { describe, expect, it } from "vitest"
import { WAVES } from "@/game/data/waves"
import { killDetailsIn } from "@/game/data/kill-details"
import { ZOMBIES } from "@/game/data/zombies/index"

const kind = Object.keys(ZOMBIES)[0]!
const line = { kind, weapon: "pistol", zone: "military", critical: false, count: 3 }

describe("the kill lines of a report", () => {
  it("tells nothing from a lie", () => {
    expect(killDetailsIn(undefined)).toEqual([])
    expect(killDetailsIn(null)).toEqual([])
    expect(killDetailsIn([])).toEqual([])
    expect(killDetailsIn({})).toBeNull()
  })

  it("keeps what a wave can hold", () => {
    expect(killDetailsIn([line, { ...line, weapon: "", zone: "forest", critical: true, count: WAVES.maxCount }])).toEqual([
      line,
      { kind, weapon: "", zone: "forest", critical: true, count: WAVES.maxCount },
    ])
  })

  it.each([
    ["a kind nobody met", { kind: "dragon" }],
    ["a weapon nobody holds", { weapon: "wand" }],
    ["a quarter nowhere", { zone: "desert" }],
    ["a critical that is not said", { critical: "yes" }],
    ["no kill", { count: 0 }],
    ["a negative count", { count: -5 }],
    ["a count that is not whole", { count: 1.5 }],
    ["more zombies than a horde", { count: WAVES.maxCount + 1 }],
  ])("refuses %s", (_, change) => {
    expect(killDetailsIn([{ ...line, ...change }])).toBeNull()
  })

  it("refuses more lines than a wave can make", () => {
    expect(killDetailsIn(Array.from({ length: 201 }, () => line))).toBeNull()
  })
})
