import { describe, expect, it } from "vitest"
import { formatDuration, formatNumber, share } from "@/lib/format"

describe("the figures of the interface", () => {
  it("count the way France does, with its narrow space", () => {
    expect(formatNumber(12480)).toBe("12\u00a0480")
  })

  it("say a duration in the units it fits in", () => {
    expect(formatDuration(59)).toBe("59 s")
    expect(formatDuration(5399)).toBe("1 h 29 min")
    expect(formatDuration(0)).toBe("0 s")
    expect(formatDuration(3661)).toBe("1 h 01 min")
    expect(formatDuration(2 * 86400 + 3 * 3600)).toBe("2 j 3 h")
  })

  it("never leave the gauge", () => {
    expect(share(5, 10)).toBe(0.5)
    expect(share(15, 10)).toBe(1)
    expect(share(-1, 10)).toBe(0)
    expect(share(1, 0)).toBe(0)
  })
})
