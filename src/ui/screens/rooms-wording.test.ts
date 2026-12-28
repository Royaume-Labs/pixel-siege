import { describe, expect, it } from "vitest"
import { sinceWording, stateWording } from "@/ui/screens/rooms-wording"

const minute = 60_000
const hour = 60 * minute

describe("how long a game has been under way", () => {
  it.each([
    [0, "depuis un instant"],
    [59_000, "depuis un instant"],
    [minute, "depuis 1 min"],
    [25 * minute, "depuis 25 min"],
    [59 * minute + 59_000, "depuis 59 min"],
    [hour, "depuis 1 h"],
    [2 * hour + 15 * minute, "depuis 2 h 15"],
    [23 * hour + 30 * minute, "depuis 23 h 30"],
    [26 * hour, "depuis 1 j"],
    [3 * 24 * hour, "depuis 3 j"],
  ])("says %i ms as %s", (elapsed, expected) => {
    expect(sinceWording(1_000_000, 1_000_000 + elapsed)).toBe(expected)
  })

  it("says nothing later than now of a clock a little behind", () => {
    expect(sinceWording(1_000_000, 999_000)).toBe("depuis un instant")
  })
})

describe("what a game is doing", () => {
  it("waits in the lobby, then fights, and says when the squad paused", () => {
    expect(stateWording({ underway: false, paused: false, wave: 0 })).toBe("en attente")
    expect(stateWording({ underway: true, paused: false, wave: 12 })).toBe("vague 12")
    expect(stateWording({ underway: true, paused: true, wave: 500 })).toBe("en pause, vague 500")
  })
})
