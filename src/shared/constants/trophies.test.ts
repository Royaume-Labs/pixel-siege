import { describe, expect, it } from "vitest"
import { trophyOf } from "@/shared/constants/trophies"

describe("trophyOf", () => {
  it.each([
    [0, "none", 150],
    [149, "none", 150],
    [150, "bronze", 750],
    [7499, "silver", 7500],
    [15000, "platinum", undefined],
  ])("gives %i kills the %s trophy", (kills, tier, next) => {
    const trophy = trophyOf(kills)
    expect(trophy.tier.id).toBe(tier)
    expect(trophy.next?.kills).toBe(next)
  })
})
