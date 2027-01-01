import { PerspectiveCamera } from "three"
import { describe, expect, it } from "vitest"

import { Liberation, focusAt } from "@/game/render/liberation"

/** The throne of Operation Royaume: the end of a nave 103.5 m long that opens south. */
const KING = {
  throne: { x: 28, z: -347.5 },
  rise: 2,
  hall: {
    length: 103.5,
    to: { x: 0, z: 1 },
  },
}
const FLOOR = 46

describe("the liberation of the kingdom", () => {
  it("waits for the king to have been met and to fall", () => {
    const liberation = new Liberation(
      focusAt(KING, FLOOR, {
        x: 0,
        y: 0,
        z: 0,
        hall: { length: 0, x: 0, z: 0 },
      }),
    )
    const shares: number[] = []
    const view = {
      liberate: (share: number) => shares.push(share),
    }
    const camera = new PerspectiveCamera()

    liberation.update(10, null, camera, [view])
    liberation.update(10, true, camera, [view])
    expect(shares).toEqual([])

    liberation.update(1, false, camera, [view])
    expect(liberation.filming).toBe(false)
    liberation.update(8, false, camera, [view])
    expect(liberation.filming).toBe(true)
    expect(shares.at(-1)).toBe(1)
  })

  it("backs away from the seat down the hall at the height of the hall, and climbs only past the door", () => {
    const focus = focusAt(KING, FLOOR, {
      x: 0,
      y: 0,
      z: 0,
      hall: { length: 0, x: 0, z: 0 },
    })
    expect([focus.x, focus.y, focus.z]).toEqual([28, FLOOR + 2, -347.5])
    expect(focus.hall).toEqual({ length: 103.5, x: 0, z: 1 })

    const liberation = new Liberation(focus)
    const camera = new PerspectiveCamera()
    liberation.update(1, true, camera, [])
    liberation.update(1.5, false, camera, [])

    // At the seat: a few metres in front of it, over it, looking back at it.
    liberation.update(0.1, false, camera, [])
    expect(camera.position.z).toBeGreaterThan(focus.z)
    expect(camera.position.z).toBeLessThan(focus.z + 16)
    expect(camera.position.y).toBeCloseTo(focus.y + 2.58, 1)
    expect(camera.position.x).toBe(focus.x)

    // Halfway down the nave: still inside, sinking towards the door, never through a wall.
    liberation.update(1.3, false, camera, [])
    expect(camera.position.z).toBeLessThan(focus.z + focus.hall.length)
    expect(camera.position.z).toBeGreaterThan(focus.z + 30)
    expect(camera.position.y).toBeGreaterThan(focus.y - 2)
    expect(camera.position.y).toBeLessThan(focus.y + 4)

    // Past the door: outside, climbing over the forecourt, the seat still in sight.
    liberation.update(6, false, camera, [])
    expect(camera.position.z).toBeGreaterThan(focus.z + focus.hall.length)
    expect(camera.position.y).toBeGreaterThan(focus.y + 20)
    expect(camera.position.x).toBe(focus.x)
  })
})
