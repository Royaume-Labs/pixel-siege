import { describe, expect, it } from 'vitest'

import { World } from '../world.ts'
import { PLAY } from './ground.ts'
import { KingdomMap } from './kingdom-map.ts'

describe('kingdom map', () => {
  const world = new World({ generator: new KingdomMap() })
  world.regenerate('ROYAUME-001')

  it('is 1.5 km across, with a free spawn', () => {
    expect(world.halfExtent).toBe(PLAY)
    const { x, z } = world.spawn
    expect(world.collideCircle({ x, z }, 0.4, 0, 1.78).hit).toBe(false)
  })

  it('stops a body against its buildings', () => {
    const house = world.colliders.find((c) => c.kind === 'wall')!
    const at = { x: house.minx, z: (house.minz + house.maxz) / 2 }
    expect(world.collideCircle(at, 0.4, 0, 1.78).hit).toBe(true)
  })

  it('is the same from one run to the next', () => {
    const again = new World({ generator: new KingdomMap() })
    again.regenerate('ROYAUME-001')
    expect(again.colliderCount).toBe(world.colliderCount)
  })

  it('keeps the line, the platforms and the launcher clear', () => {
    const { train, launcher } = world.kingdom!
    const cars = new Set(train.cars.flatMap((car) => car.colliders))
    const across = world.colliders.filter(
      (c) =>
        !cars.has(c) &&
        c.maxx > train.from - 12 &&
        c.minx < train.to + 12 &&
        c.minz < train.z + 1.4 &&
        c.maxz > train.z - 1.4 &&
        c.miny < 3,
    )
    expect(across).toEqual([])
    const foot = world.colliders.filter(
      (c) =>
        c.kind !== 'launcher' &&
        Math.abs((c.minx + c.maxx) / 2 - launcher.x) < 8 &&
        Math.abs((c.minz + c.maxz) / 2 - launcher.z) < 6,
    )
    expect(foot).toEqual([])
  })

  it('closes the hill of the castle but leaves its staircase', () => {
    const hit = (x: number, z: number) =>
      world.collideCircle({ x, z }, 0.4, 0, 1.78).hit
    expect(hit(60, -185)).toBe(true)
    expect(hit(0, -175)).toBe(true)
    expect(hit(0, -138)).toBe(false)
  })
})
