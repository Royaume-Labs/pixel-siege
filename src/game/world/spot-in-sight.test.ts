import { describe, expect, it } from "vitest"
import { SeededRandom } from "@/game/core/rng"
import { createBox, createBoxWorld } from "@/game/systems/player/player-test-world"
import { randomSpotInSight } from "@/game/world/spot-in-sight"

const EYE = 1.64
const RING = { min: 5, max: 10 }
const REACH = RING.min + (RING.max - RING.min) * Math.sqrt(0.5)
const player = { x: 0, z: 0 }

/** Draws an angle then a distance per attempt, each angle a share of a turn. */
function drawn(...turns: number[]) {
  const draws = turns.flatMap((turn) => [turn, 0.5])

  let next = 0
  return {
    random: () => draws[next++] ?? 0.5,
    taken: () => next,
  }
}

describe("randomSpotInSight", () => {
  it("finds a free spot in the ring, the same for the same draws", () => {
    const world = createBoxWorld({ box: createBox({ minx: -1, maxx: 1, miny: 0, maxy: 3, minz: 6, maxz: 6.5 }) })
    const find = () => {
      const rng = new SeededRandom(5)
      const spots = Array.from({ length: 40 }, () => randomSpotInSight(world, () => rng.next(), player, EYE, RING, 10))

      for (const spot of spots) {
        expect(spot).not.toBeNull()
        expect(Math.hypot(spot!.x, spot!.z)).toBeGreaterThanOrEqual(RING.min)
        expect(Math.hypot(spot!.x, spot!.z)).toBeLessThanOrEqual(RING.max)
        expect(world.spawnManager.isFreeSpot(spot!.x, spot!.z)).toBe(true)
      }

      return spots
    }

    expect(find()).toEqual(find())
  })

  it("passes over a spot a wall hides for the first one in sight", () => {
    // A wall across the north of the player.
    const world = createBoxWorld({ box: createBox({ minx: -30, maxx: 30, miny: 0, maxy: 3, minz: 6, maxz: 7 }) })
    const { random, taken } = drawn(0.25, 0.75)
    const spot = randomSpotInSight(world, random, player, EYE, RING, 10)!

    expect(spot.z).toBeCloseTo(-REACH)
    expect(taken()).toBe(4)
  })

  it("settles for the last free spot when every one is hidden", () => {
    // A wall through the player: whatever the ring holds is behind it.
    const world = createBoxWorld({ box: createBox({ minx: -30, maxx: 30, miny: 0, maxy: 3, minz: -0.5, maxz: 0.5 }) })
    const { random, taken } = drawn(0.05, 0.55)
    const spot = randomSpotInSight(world, random, player, EYE, RING, 2)!

    expect(spot.x).toBeCloseTo(-REACH * Math.cos(0.1 * Math.PI))
    expect(spot.z).toBeCloseTo(-REACH * Math.sin(0.1 * Math.PI))
    expect(taken()).toBe(4)
  })

  it("leaves out the spots `clear` refuses", () => {
    const world = createBoxWorld()
    const { random } = drawn(0, 0.5)
    const spot = randomSpotInSight(world, random, player, EYE, RING, 10, (x) => x < 0)!

    expect(spot.x).toBeCloseTo(-REACH)
  })

  it("gives up when nothing is free", () => {
    const world = createBoxWorld({ box: createBox({ minx: -80, maxx: 80, miny: 0, maxy: 3, minz: -80, maxz: 80 }) })

    expect(randomSpotInSight(world, () => 0.5, player, EYE, RING, 10)).toBeNull()
  })
})
