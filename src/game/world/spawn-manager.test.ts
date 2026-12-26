import { describe, expect, it, vi } from 'vitest'
import { SeededRandom } from '../core/rng.ts'
import { Collider } from './collision/collider.ts'
import { SpawnManager } from './spawn-manager.ts'

const box = (options = {}) =>
  new Collider({
    minx: 10,
    maxx: 12,
    miny: 0,
    maxy: 3,
    minz: 10,
    maxz: 12,
    ...options,
  })

const around = (...colliders: Collider[]) =>
  new SpawnManager({ colliders, halfExtent: 80 })

describe('SpawnManager', () => {
  it('keeps away from the walls and from the edge of the map', () => {
    const spots = around(box())
    expect(spots.isFreeSpot(0, 0)).toBe(true)
    expect(spots.isFreeSpot(11, 11)).toBe(false)
    expect(spots.isFreeSpot(13.2, 11)).toBe(false)
    expect(spots.isFreeSpot(13.4, 11)).toBe(true)
    expect(spots.isFreeSpot(13.4, 11, 1)).toBe(false)
    expect(spots.isFreeSpot(76, 0)).toBe(true)
    expect(spots.isFreeSpot(78, 0)).toBe(false)
  })

  it('ignores what does not stop a body', () => {
    for (const options of [{ alive: false }, { solid: false }, { maxy: 0.4 }]) {
      expect(around(box(options)).isFreeSpot(11, 11)).toBe(true)
    }
  })

  it('finds free spots in the ring, the same for the same draws', () => {
    const spots = around(box())
    const find = () => {
      const rng = new SeededRandom(3)
      return Array.from({ length: 50 }, () =>
        spots.randomFreeSpot(() => rng.next(), { x: 11, z: 11 }, 5, 20),
      )
    }
    for (const spot of find()) {
      const distance = Math.hypot(spot!.x - 11, spot!.z - 11)
      expect(distance).toBeGreaterThanOrEqual(5)
      expect(distance).toBeLessThanOrEqual(20)
      expect(spots.isFreeSpot(spot!.x, spot!.z)).toBe(true)
    }
    expect(find()).toEqual(find())
  })

  it('gives up when nothing is free', () => {
    const random = vi.fn(() => 0.5)
    const walled = around(box({ minx: -80, maxx: 80, minz: -80, maxz: 80 }))
    expect(walled.randomFreeSpot(random, { x: 0, z: 0 }, 1, 9)).toBeNull()
    expect(random).toHaveBeenCalledTimes(400)
  })
})
