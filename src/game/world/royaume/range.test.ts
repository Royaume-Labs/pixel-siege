import { expect, it } from "vitest"
import { RANGE } from "@/game/world/royaume/config"
import { ShootingRange } from "@/game/world/royaume/range"

it("raises its targets, counts the hits and lets the fallen rise again", () => {
  const range = new ShootingRange()
  const [t] = range.targets
  const fire = (y: number) => range.shoot(t.x, t.y + y, RANGE.z, 0, 0, -1, 200)
  expect(fire(1)).toBe(0)
  range.toggle()
  range.update(1)
  expect(fire(1)).toBe(10)
  range.update(1)
  // The one behind stands in the next lane: nothing is left in the line of fire.
  expect(t.up).toBe(0)
  range.update(2)
  range.update(1)
  expect(fire(1.6)).toBe(20)
  expect(range.score).toBe(30)
  range.toggle()
  range.update(1)
  expect(range.targets.every((q) => q.up === 0)).toBe(true)
})

it("has its lever within reach of the firing line only", () => {
  const range = new ShootingRange()
  expect(range.canUse(RANGE.lever.x, RANGE.lever.z + 1)).toBe(true)
  expect(range.canUse(RANGE.x, RANGE.z)).toBe(false)
})
