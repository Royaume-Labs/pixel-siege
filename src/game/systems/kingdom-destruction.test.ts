import { describe, expect, it } from 'vitest'

import { carve } from '../world/royaume/carve.ts'
import { KingdomMap } from '../world/royaume/kingdom-map.ts'
import { World } from '../world/world.ts'
import { KingdomDestruction } from './kingdom-destruction.ts'

const box = { minx: 0, maxx: 10, miny: 0, maxy: 10, minz: 0, maxz: 2 }
const volume = (b: typeof box) =>
  (b.maxx - b.minx) * (b.maxy - b.miny) * (b.maxz - b.minz)

describe('carve', () => {
  it('keeps everything around the hole, and nothing inside', () => {
    const hole = { minx: 4, maxx: 6, miny: 1, maxy: 3, minz: -1, maxz: 3 }
    const pieces = carve(box, hole)!
    const left = pieces.reduce((sum, piece) => sum + volume(piece), 0)
    expect(left).toBeCloseTo(volume(box) - 2 * 2 * 2)
  })

  it('leaves alone what the hole misses', () => {
    expect(carve(box, { ...box, minx: 20, maxx: 22 })).toBeNull()
  })
})

describe('destruction of the kingdom', () => {
  const world = new World({ generator: new KingdomMap() })
  const events = { emit() {} }
  // A tall wall of the town, far from the rampart and the castle.
  const find = () =>
    world.colliders.find(
      (c) =>
        c.kind === 'wall' &&
        c.minz > 100 &&
        c.maxz < 400 &&
        Math.abs(c.minx) < 300 &&
        c.maxy > 6 &&
        c.width < 14,
    )!

  it('levels a house a missile falls on, down to its stubs', () => {
    world.regenerate('ROYAUME-001')
    const wall = find()
    const at = { x: wall.minx, z: (wall.minz + wall.maxz) / 2 }
    const system = new KingdomDestruction({ world, events })
    expect(world.collideCircle(at, 0.4, 3, 1.78).hit).toBe(true)
    system.blast(at.x, 0, at.z, 30, 18)
    expect(world.collideCircle(at, 0.4, 3, 1.78).hit).toBe(false)
    expect(world.collideCircle(at, 0.4, 0, 1).hit).toBe(true)
    expect(system.history).toHaveLength(1)
  })

  it('leaves the throne and the rampart standing', () => {
    world.regenerate('ROYAUME-001')
    const count = world.colliderCount
    const system = new KingdomDestruction({ world, events })
    system.blast(0, 0, -122, 30, 18)
    system.blast(0, 0, -750, 30, 18)
    expect(world.colliderCount).toBe(count)
  })
})
