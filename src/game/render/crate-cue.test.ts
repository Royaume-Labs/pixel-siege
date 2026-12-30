import { describe, expect, it } from "vitest"
import { CUE, createCrateCue } from "@/game/render/crate-cue"

describe("the cue in the slit of a crate", () => {
  it("is nothing while nobody asks, rises fast once the button is hovered or held, and fades slower once let go", () => {
    const cue = createCrateCue()

    expect(cue.read(1 / 60, true)).toBe(0)
    cue.cue(true)

    const rising = Array.from({ length: 120 }, () => cue.read(1 / 60, true))
    expect(rising[0]).toBeGreaterThan(0)
    expect(rising.every((level, at) => at === 0 || level > (rising[at - 1] as number))).toBe(true)
    expect(rising.at(-1)).toBeCloseTo(CUE.level, 4)
    // A fifth of a second of hover shows most of it.
    expect(rising[11]).toBeGreaterThan(CUE.level * 0.7)

    cue.cue(false)
    const top = rising.at(-1)!
    const fading = Array.from({ length: 120 }, () => cue.read(1 / 60, true))
    expect(fading.every((level, at) => level < top && (at === 0 || level < (fading[at - 1] as number)))).toBe(true)
    expect(fading.at(-1)).toBeCloseTo(0, 1)
    // Released, it is gone in two seconds: a twelfth of it is left at most.
    expect(fading.at(-1)).toBeLessThan(CUE.level / 12)
  })

  it("is nothing once the crate no longer waits, however it is asked", () => {
    const cue = createCrateCue()

    cue.cue(true)
    expect(cue.read(1, true)).toBe(CUE.level)
    expect(cue.read(1 / 60, false)).toBe(0)
    expect(cue.read(1, false)).toBe(0)
  })
})
