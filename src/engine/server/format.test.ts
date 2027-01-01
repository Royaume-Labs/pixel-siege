import { describe, expect, it } from "vitest"
import { formatBoostCountdown, formatDecimal, formatNumber } from "@/engine/server/format"

describe("the figures of the interface", () => {
  it("are French: a thin space between the thousands, a comma for the decimals", () => {
    expect(formatNumber(12_460)).toBe("12\u202f460")
    expect(formatDecimal(12.5, 1)).toBe("12,5")
    expect(formatDecimal(12.25, 1)).toBe("12,3")
  })

  it("read a countdown as the player does", () => {
    expect(formatBoostCountdown(30 * 60 - 1)).toBe("29 min 59 s")
    expect(formatBoostCountdown(90 * 60)).toBe("1 h 30 min")
    expect(formatBoostCountdown(-5)).toBe("0 s")
  })
})
