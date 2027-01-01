import { describe, expect, it } from "vitest"
import { hudFit, hudOffset } from "@/lib/hud-placement"

describe("where a zone of the HUD stands", () => {
  it("stays against the edge it was left against, whatever the screen", () => {
    const end = hudFit({ offset: 1300, size: 300, stage: 1600 })
    expect(end).toBe(100)
    expect(hudOffset(end, 300, 2560)).toBe(2260)
    expect(hudOffset(end, 480, 4096)).toBe(3616)
    const start = hudFit({ offset: 0, size: 300, stage: 1600 })
    expect(start).toBe(0)
    expect(hudOffset(start, 300, 2560)).toBe(0)
  })

  it("stays centred where it was centred", () => {
    const middle = hudFit({ offset: 650, size: 300, stage: 1600 })
    expect(middle).toBe(50)
    expect(hudOffset(middle, 300, 2560)).toBe(1130)
    expect(hudOffset(middle, 480, 4096)).toBe(1808)
  })

  it("splits the room around a zone the same way on any screen", () => {
    const quarter = hudFit({ offset: 325, size: 300, stage: 1600 })
    expect(quarter).toBe(25)
    expect(hudOffset(quarter, 300, 2560)).toBe(565)
  })

  it("gives the whole scene to a zone as big as it, and never lets one leave", () => {
    expect(hudFit({ offset: 40, size: 1600, stage: 1600 })).toBe(0)
    expect(hudFit({ offset: -50, size: 300, stage: 1600 })).toBe(0)
    expect(hudFit({ offset: 5000, size: 300, stage: 1600 })).toBe(100)
  })

  it("finds back the spot a zone stood on when it was taken", () => {
    for (const offset of [0, 24, 325, 800, 1300]) {
      const fit = hudFit({ offset, size: 300, stage: 1600 })
      expect(hudOffset(fit, 300, 1600)).toBeCloseTo(offset)
    }
  })
})
