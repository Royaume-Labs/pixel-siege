import { describe, expect, it } from "vitest"

import { grenadeArc } from "@/game/systems/combat/grenade-arc"

const open = {
  rayWorld: () => null,
}
const thrown = {
  from: { x: 0, y: 1.6, z: 0 },
  velocity: { x: 0, y: 4, z: -20 },
  gravity: 14,
  life: 2.5,
  minY: 0.05,
}

describe("the arc of a grenade", () => {
  it("ends on the ground ahead", () => {
    const end = grenadeArc(thrown, open).at(-1)!
    expect(end.y).toBe(0.05)
    expect(end.z).toBeLessThan(-10)
  })

  it("stops at what it hits", () => {
    const wall = {
      rayWorld: (_x: number, _y: number, z: number) => (z < -4 ? { t: 0 } : null),
    }
    expect(grenadeArc(thrown, wall).at(-1)!.z).toBeGreaterThan(-5)
  })
})
