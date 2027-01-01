import { describe, expect, it } from "vitest"

import { QUALITY } from "@/game/render/quality"

describe("the tiers of quality", () => {
  it("draw the look of the map at the highest tier, keep the bloom at the middle one, and neither at the lowest", () => {
    // The look the map was validated with: a light bloom on a multisampled image.
    expect(QUALITY.high).toMatchObject({ bloom: true, samples: 4, shadowMapSize: 4096, drawDistance: 1 })
    expect(QUALITY.medium).toMatchObject({ bloom: true, samples: 2, shadowMapSize: 2048, drawDistance: 0.6 })
    expect(QUALITY.low).toMatchObject({ bloom: false, samples: 0, shadowMapSize: 0, drawDistance: 0.4 })
  })

  it("never draw the map nearer at a higher tier than at a lower one", () => {
    expect(QUALITY.high.drawDistance).toBeGreaterThan(QUALITY.medium.drawDistance)
    expect(QUALITY.medium.drawDistance).toBeGreaterThan(QUALITY.low.drawDistance)
    expect(QUALITY.high.pixelRatio).toBeGreaterThanOrEqual(QUALITY.medium.pixelRatio)
    expect(QUALITY.medium.pixelRatio).toBeGreaterThanOrEqual(QUALITY.low.pixelRatio)
  })
})
