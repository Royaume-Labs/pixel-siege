import { expect, test } from "vitest"
import { SeededRandom } from "@/game/core/rng"
import { DEFAULT_MODE, mapForMode } from "@/game/world/maps"
import { isWalkable, kindAt } from "@/game/world/royaume/grid"
import { SpawnManager } from "@/game/world/spawn-manager"
import { World } from "@/game/world/world"

const world = new World({ generator: mapForMode(DEFAULT_MODE) }).regenerate("A")
const heightAt = (x: number, z: number) => world.heightAt(x, z)

/** Where a player stands on each floor of the map, and how high it is. */
const FLOORS = [
  { name: "market", x: -32, z: 200, height: 0 },
  { name: "city", x: 200, z: 20, height: 10 },
  { name: "garrison", x: -300, z: 0, height: 20 },
  { name: "kingdom", x: -100, z: -250, height: 40 },
] as const

/** Spots drawn around a player, as a wave brings its zombies. */
const spotsAround = (x: number, z: number, count = 60) => {
  const random = new SeededRandom(7)

  return Array.from({ length: count }, () => world.spawnManager.randomFreeSpot(() => random.next(), { x, z }, 15, 34))
}

test.each(FLOORS)("brings the wave up on the floor of a player in the $name, on ground one walks", ({ x, z, height }) => {
  expect(heightAt(x, z)).toBe(height)

  const spots = spotsAround(x, z)
  const found = spots.filter((spot) => spot !== null)

  expect(found.length).toBeGreaterThan(20)

  for (const spot of found) {
    // Never in the moat, on a roof nor behind a rampart: a cell one walks, on the player's floor, with room for a body.
    expect(isWalkable(kindAt(spot.x, spot.z)), `${spot.x},${spot.z}`).toBe(true)
    expect(Math.abs(heightAt(spot.x, spot.z) - height)).toBeLessThanOrEqual(2)
    expect(world.collideCircle({ x: spot.x, z: spot.z }, 0.4, heightAt(spot.x, spot.z), 1.8).hit).toBe(false)
  }
})

test("refuses a spot in the moat, and one outside the playable square", () => {
  expect(kindAt(-200, 350)).toBe("w")
  expect(world.spawnManager.isFreeSpot(-200, 350)).toBe(false)
  expect(world.spawnManager.isFreeSpot(600, 600)).toBe(false)
})

test("never draws a spot beyond a step a body could not climb, even one that is free and walked", () => {
  // A floor five metres above the player's, starting ten metres east of them.
  const terrain = {
    halfExtent: 80,
    heightAt: (x: number) => (x > 10 ? 5 : 0),
    walkableAt: () => true,
  }
  const spots = new SpawnManager({ terrain })
  const random = new SeededRandom(3)

  expect(spots.isFreeSpot(30, 0)).toBe(true)

  for (let i = 0; i < 200; i++) {
    const spot = spots.randomFreeSpot(() => random.next(), { x: 0, z: 0 }, 15, 34)

    if (spot) expect(spot.x, `${spot.x},${spot.z}`).toBeLessThan(10)
  }
})

test("walks up to a spot over a ramp, when the ground rises gently all the way", () => {
  const terrain = {
    halfExtent: 80,
    heightAt: (x: number) => x * 0.2,
    walkableAt: () => true,
  }
  const spots = new SpawnManager({ terrain })
  const random = new SeededRandom(3)
  const found = Array.from({ length: 50 }, () => spots.randomFreeSpot(() => random.next(), { x: 0, z: 0 }, 15, 34)).filter((spot) => spot !== null)

  expect(found.length).toBeGreaterThan(30)
  expect(found.some((spot) => spot.x > 15)).toBe(true)
})
