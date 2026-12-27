import { expect, test } from 'vitest'
import { groundHeight } from '@/game/world/royaume/ground'
import { chestFloor } from '@/game/world/loot-ground'

const flat = () => 3

test('leaves a chest on flat ground where it stands', () => {
  expect(chestFloor(flat, 10, -20, 0.77, 0.6)).toBe(3)
})

test('rests a chest on the slope of the castle ramp over its lowest corner', () => {
  // The ramp climbs towards the castle: its height falls as `z` grows.
  const z = -300
  const floor = chestFloor(groundHeight, 0, z, 0.77, 0.6)

  expect(floor).toBeCloseTo(groundHeight(0, z + 0.6))
  expect(floor).toBeLessThan(groundHeight(0, z))
  expect(floor).toBeGreaterThan(groundHeight(0, z) - 0.4)
})

test('keeps a chest on the flat top of the hill, and on the lower step at the edge of the dais', () => {
  expect(chestFloor(groundHeight, 100, -450, 0.77, 0.6)).toBe(40)
  expect(groundHeight(0, -519)).toBeCloseTo(40.39)
  expect(chestFloor(groundHeight, 0, -519, 0.77, 0.6)).toBe(40)
})
