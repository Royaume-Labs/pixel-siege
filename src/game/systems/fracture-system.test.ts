import { describe, expect, it } from 'vitest'
import { EventBus } from '../core/event-bus.ts'
import { Collider } from '../world/collision/collider.ts'
import {
  FRACTURE_EVENTS,
  FractureSystem,
  cellsOf,
  supported,
  type Fracture,
} from './fracture-system.ts'

const flat = () => 0

const box = (
  [minx, maxx]: number[],
  [miny, maxy]: number[],
  [minz, maxz]: number[],
  kind = 'wall',
) => new Collider({ minx, maxx, miny, maxy, minz, maxz, kind })

/** A 12 by 12 house: four walls and a roof. */
const house = () => ({
  id: 'house',
  colliders: [
    box([0, 12], [0, 6], [0, 0.3]),
    box([0, 12], [0, 6], [11.7, 12]),
    box([0, 0.3], [0, 6], [0.3, 11.7]),
    box([11.7, 12], [0, 6], [0.3, 11.7]),
    box([0, 12], [6, 6.3], [0, 12], 'roof'),
  ],
})

function setup() {
  const events = new EventBus()
  const colliders = new Set<Collider>()
  const facts: Fracture[] = []
  events.on(FRACTURE_EVENTS.FRACTURED, (fact: Fracture) => facts.push(fact))
  const system = new FractureSystem(
    {
      heightAt: flat,
      addCollider: (collider) => Boolean(colliders.add(collider)),
      removeCollider: (collider) => colliders.delete(collider),
      removeStructure: () => true,
    },
    events,
  )
  return { system, colliders, facts }
}

describe('cellsOf', () => {
  it('cuts a box into cells of two metres at most', () => {
    const cells = cellsOf([box([0, 8], [0, 4], [0, 0.3])])
    expect(cells).toHaveLength(8)
    expect(cells[0]).toMatchObject({ maxx: 2, maxy: 2, maxz: 0.3 })
  })
})

describe('supported', () => {
  it('lets go of what nothing carries', () => {
    const cells = cellsOf([
      box([0, 2], [0, 2], [0, 2]),
      box([0, 2], [5, 7], [0, 2]),
      box([2, 16], [0, 2], [0, 2]),
      box([30, 32], [4, 6], [0, 2]),
    ])
    const holds = supported(cells, flat)
    expect(holds.size).toBe(cells.length - 2)
  })

  it('holds a short overhang but not a long one', () => {
    const cells = cellsOf([
      box([0, 2], [0, 4], [0, 2]),
      box([0, 16], [4, 6], [0, 2]),
    ])
    const held = [...supported(cells, flat)].filter(({ miny }) => miny === 4)
    expect(held).toHaveLength(4)
  })
})

describe('FractureSystem', () => {
  it('punches a hole and leaves the rest standing', () => {
    const { system, colliders, facts } = setup()
    expect(system.hit(house(), 6, 1, 0, { carve: 2 })).toBe(true)
    const [{ kept, fallen }] = facts
    expect(fallen.length).toBeGreaterThan(0)
    expect(kept.length).toBeGreaterThan(fallen.length * 4)
    expect(colliders.size).toBe(kept.length)
  })

  it('drops the roof once the walls are sheared off', () => {
    const { system, facts } = setup()
    system.hit(house(), -20, 0, 0, { carve: 1, above: 1.5 })
    expect(facts[0].kept.every(({ kind }) => kind === 'wall')).toBe(true)
  })

  it('breaks a wreck further and ignores a miss', () => {
    const { system, colliders, facts } = setup()
    expect(system.hit(house(), 50, 0, 50, { carve: 3 })).toBe(false)
    system.hit(house(), 0, 1, 0, { carve: 3 })
    const before = colliders.size
    system.again(12, 1, 12, { carve: 4 })
    expect(colliders.size).toBeLessThan(before)
    expect(facts).toHaveLength(2)
  })
})
