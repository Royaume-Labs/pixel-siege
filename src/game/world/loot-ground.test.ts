import { expect, test } from "vitest"
import { heightAt } from "@/game/world/royaume/grid"
import { chestFloor } from "@/game/world/loot-ground"

const flat = () => 3

test("leaves a chest on flat ground where it stands", () => {
  expect(chestFloor(flat, 10, -20, 0.77, 0.6)).toBe(3)
})

test("rests a chest on the slope of a flight over its lowest corner", () => {
  // The first flight climbs north, up to the garrison: its height falls as `z` grows.
  const [x, z] = [-282, 140]
  const floor = chestFloor(heightAt, x, z, 0.77, 0.6)

  expect(floor).toBeCloseTo(heightAt(x, z + 0.6))
  expect(floor).toBeLessThan(heightAt(x, z))
  expect(floor).toBeGreaterThan(heightAt(x, z) - 0.4)
})

test("keeps a chest on the flat floor of the throne hall, and on the lower level at the edge of its rise", () => {
  expect(chestFloor(heightAt, 28, -350, 0.77, 0.6)).toBe(46)
  // The hall of the throne rises three metres over the nave in six metres: a third of a metre into the rise, the chest stands on the nave.
  expect(heightAt(28, -327.3)).toBeCloseTo(43.15)
  expect(chestFloor(heightAt, 28, -327.3, 0.77, 0.6)).toBe(43)
})
