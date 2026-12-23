import { describe, expect, it } from 'vitest'

import { SeededRandom } from '../core/rng.ts'
import type { GenerationRng } from './building-modules.ts'
import type { StructureRegistry } from './structures/structure-registry.ts'
import {
  PropPlacer,
  readPropSteps,
  type PropStep,
  type PropStepInput,
} from './prop-placement.ts'
import { createLegacyStructureRegistry } from './structures/legacy-buildings.ts'
import { LEGACY_PROP_DEFINITIONS } from './structures/legacy-props.ts'
import { Prop } from './structures/prop.ts'
import {
  MAP_SIZE,
  OCCUPANCY,
  TILE_SIZE,
  WORLD_HALF_EXTENT,
} from './world-constants.ts'

/** The road-line step shape, to read its own fields. */
type RoadLine = Extract<PropStep, { pattern: 'road-line' }>

const SEED_HEX = 'a079f804'
const THEME_ID = 'ruins'

function definitionById(id: string) {
  const definition = LEGACY_PROP_DEFINITIONS.find((entry) => entry.id === id)
  if (definition === undefined) throw new Error(`Missing prop "${id}"`)
  return definition
}

function entryOf(id: string) {
  const definition = definitionById(id)
  return {
    definition,
    steps: readPropSteps(definition),
  }
}

/** Every legacy prop step, keyed by its legacy order. */
function allEntries() {
  return LEGACY_PROP_DEFINITIONS.map((definition) => ({
    definition,
    steps: readPropSteps(definition),
  }))
}

function createOccupancy(fill: number = OCCUPANCY.FREE) {
  const occupancy = new Int8Array(MAP_SIZE * MAP_SIZE)
  occupancy.fill(fill)
  return occupancy
}

function createPlacer({
  occupancy = createOccupancy(),
  rng = new SeededRandom(7),
  registry = createLegacyStructureRegistry(),
}: {
  occupancy?: Int8Array
  rng?: GenerationRng
  registry?: StructureRegistry
} = {}) {
  return new PropPlacer({
    occupancy,
    rng,
    registry,
    seedHex: SEED_HEX,
    themeId: THEME_ID,
  })
}

/** Occupancy with buildings everywhere except a horizontal free strip. */
function createStripOccupancy() {
  const occupancy = createOccupancy(OCCUPANCY.STRUCTURE)
  for (let j = 30; j <= 33; j++) {
    for (let i = 8; i <= 60; i++) {
      occupancy[j * MAP_SIZE + i] = OCCUPANCY.FREE
    }
  }
  return occupancy
}

/** Scripted rng: every method reads from fixed queues and records its calls. */
function createScriptedRng({
  ints = [],
  ranges = [],
  chances = [],
  picks = [],
}: {
  ints?: number[]
  ranges?: number[]
  chances?: boolean[]
  picks?: unknown[]
}) {
  const calls: (string | number)[][] = []
  return {
    calls,
    next(): number {
      throw new Error('next is not scripted')
    },
    int(min: number, max: number) {
      calls.push(['int', min, max])
      const value = ints.shift()
      if (value === undefined) throw new Error('int queue exhausted')
      return value
    },
    range(min: number, max: number) {
      calls.push(['range', min, max])
      const value = ranges.shift()
      if (value === undefined) return (min + max) / 2
      return value
    },
    chance(probability: number) {
      calls.push(['chance', probability])
      const value = chances.shift()
      if (value === undefined) return false
      return value
    },
    pick<T>(array: T[]): T {
      calls.push(['pick', array.length])
      const value = picks.shift()
      return value === undefined ? array[0] : (value as T)
    },
    shuffle<T>(array: T[]) {
      calls.push(['shuffle', array.length])
      return array.slice()
    },
  }
}

describe('readPropSteps', () => {
  it('normalizes the legacy prop steps and returns them frozen', () => {
    const steps = readPropSteps(definitionById('lamp'))

    expect(Object.isFrozen(steps)).toBe(true)
    expect(steps.map((step) => step.pattern)).toEqual(['road-line', 'ring'])
    expect((steps[0] as RoadLine).line).toEqual({ from: -26, to: 26, step: 9 })
    expect((steps[0] as RoadLine).placements[0]).toEqual({
      x: { kind: 'road', offset: 3.6 },
      z: { kind: 'fixed', value: -4.6 },
    })
    expect(steps[1]).toEqual({
      order: 9,
      pattern: 'ring',
      count: 4,
      radius: 7.5,
      startAngle: Math.PI / 4,
      angleStep: Math.PI / 2,
    })
  })

  it('returns an empty list when a definition declares no step', () => {
    const steps = readPropSteps({
      id: 'empty',
      generation: { placement: {} },
    })

    expect(steps).toEqual([])
  })

  it('fails loudly on an unknown pattern, field or malformed range', () => {
    const withSteps = (step: object) => ({
      id: 'broken',
      // Malformed on purpose.
      generation: { placement: { steps: [step as PropStepInput] } },
    })

    expect(() =>
      readPropSteps(withSteps({ order: 1, pattern: 'spiral' })),
    ).toThrow(/pattern "spiral" is unknown/)
    expect(() =>
      readPropSteps(
        withSteps({
          order: 1,
          pattern: 'free-spot',
          minRadius: 4,
          count: 2,
          colour: 'red',
        }),
      ),
    ).toThrow(/unknown field "colour"/)
    expect(() =>
      readPropSteps(
        withSteps({
          order: 1,
          pattern: 'free-spot',
          minRadius: 4,
          count: { min: 5, max: 2 },
        }),
      ),
    ).toThrow(/greater than or equal to min/)
    expect(() =>
      readPropSteps(
        withSteps({
          order: 1,
          pattern: 'ring',
          count: 2,
          radius: 0,
          startAngle: 0,
          angleStep: 1,
        }),
      ),
    ).toThrow(/greater than 0/)
    expect(() =>
      readPropSteps(
        withSteps({
          order: 1,
          pattern: 'free-spot',
          minRadius: 4,
          count: 2,
          rerollCount: 'yes',
        }),
      ),
    ).toThrow(/rerollCount must be a boolean/)
  })
})

describe('PropPlacer', () => {
  it('places the legacy props in the legacy accessory order', () => {
    // Declared backwards on purpose: `placeAll` sorts every step by `order`.
    const steps = readPropSteps(definitionById('lamp'))
    const entries = [
      { definition: definitionById('lamp'), steps: steps.slice().reverse() },
      entryOf('crate'),
      entryOf('barrel'),
      entryOf('palisade'),
      entryOf('tree'),
      entryOf('rock'),
      entryOf('container'),
    ]

    const props = createPlacer().placeAll(entries, [
      { source: 'prop-stash', definitionId: 'crate', x: 2, z: 3, size: 1.4 },
    ])

    const sequence = []
    for (const prop of props) {
      const last = sequence[sequence.length - 1]
      if (last === undefined || last.id !== prop.definitionId) {
        sequence.push({ id: prop.definitionId, count: 1 })
      } else {
        last.count += 1
      }
    }
    expect(sequence.map((entry) => entry.id)).toEqual([
      'container',
      'rock',
      'tree',
      'palisade',
      'barrel',
      'crate',
      'lamp',
      'crate',
      'lamp',
    ])
    expect(props.every((prop) => prop instanceof Prop)).toBe(true)
    expect(props.every((prop) => prop.category === 'prop')).toBe(true)
  })

  it('is deterministic for a given seed', () => {
    const run = () =>
      createPlacer()
        .placeAll(allEntries())
        .map((prop) => prop.id)

    expect(run()).toEqual(run())
  })

  it('takes free tiles only, marks them ACCESSORY and consumes them', () => {
    const occupancy = createOccupancy()
    // Block the tile the first container would take.
    const blockedI = 10
    const blockedJ = 12
    occupancy[blockedJ * MAP_SIZE + blockedI] = OCCUPANCY.STRUCTURE
    const placer = createPlacer({ occupancy, rng: new SeededRandom(11) })

    const first = placer.takeSpot(14)
    const second = placer.takeSpot(14)

    expect(first).not.toBeNull()
    expect(second).not.toBeNull()
    expect(first).not.toEqual(second)
    expect(first!.x).not.toBe(0)
    expect(Math.hypot(first!.x, first!.z)).toBeGreaterThanOrEqual(14)
    expect(occupancy[first!.j * MAP_SIZE + first!.i]).toBe(OCCUPANCY.ACCESSORY)
    expect(occupancy[second!.j * MAP_SIZE + second!.i]).toBe(
      OCCUPANCY.ACCESSORY,
    )
    expect(occupancy[blockedJ * MAP_SIZE + blockedI]).toBe(OCCUPANCY.STRUCTURE)
    // Tile centre of a cell: `(i + 0.5 - MAP/2) * TILE_SIZE`.
    expect(first!.x).toBe((first!.i + 0.5 - MAP_SIZE / 2) * TILE_SIZE)
    expect(first!.z).toBe((first!.j + 0.5 - MAP_SIZE / 2) * TILE_SIZE)
  })

  it('keeps the legacy border tiles out of the free spot list', () => {
    const occupancy = createOccupancy(OCCUPANCY.STRUCTURE)
    for (let i = 0; i < MAP_SIZE; i++) {
      occupancy[i] = OCCUPANCY.FREE
      occupancy[(MAP_SIZE - 1) * MAP_SIZE + i] = OCCUPANCY.FREE
      occupancy[i * MAP_SIZE] = OCCUPANCY.FREE
      occupancy[i * MAP_SIZE + MAP_SIZE - 1] = OCCUPANCY.FREE
    }
    const placer = createPlacer({ occupancy })

    expect(placer.takeSpot(0)).toBeNull()
  })

  it('returns null and consumes no tile when no free spot is far enough', () => {
    const occupancy = createOccupancy(OCCUPANCY.STRUCTURE)
    // A single free tile right next to the centre: closer than minRadius.
    const i = MAP_SIZE / 2 - 1
    const j = MAP_SIZE / 2 - 1
    occupancy[j * MAP_SIZE + i] = OCCUPANCY.FREE
    const placer = createPlacer({ occupancy })

    expect(placer.takeSpot(14)).toBeNull()
    expect(occupancy[j * MAP_SIZE + i]).toBe(OCCUPANCY.FREE)
  })

  it('draws the count once per step when rerollCount is not set', () => {
    const occupancy = createOccupancy()
    const rng = createScriptedRng({ ints: [2] })
    const placer = createPlacer({ occupancy, rng })
    const step = {
      order: 1,
      pattern: 'free-spot',
      minRadius: 0,
      count: { min: 1, max: 3 },
      rerollCount: false,
    } as PropStep

    const props = placer.placeAll([
      { definition: definitionById('rock'), steps: [step] },
    ])

    expect(props).toHaveLength(2)
    expect(rng.calls.filter(([name]) => name === 'int')).toEqual([
      ['int', 1, 3],
    ])
  })

  it('re-evaluates the legacy count on every loop test when rerollCount is set', () => {
    // Legacy `for(i=0;i<rng.int(min,max);i++)`: with the queue [3, 3, 3, 3]
    // the loop tests 0<3, 1<3, 2<3 then stops on 3<3 → three props, four
    // draws, and the scale draw of each rock sits between two count draws.
    const occupancy = createOccupancy()
    const rng = createScriptedRng({ ints: [3, 3, 3, 3] })
    const placer = createPlacer({ occupancy, rng })
    const step = {
      order: 2,
      pattern: 'free-spot',
      minRadius: 0,
      count: { min: 8, max: 12 },
      scale: { min: 0.9, max: 1.6 },
      rerollCount: true,
    } as PropStep

    const props = placer.placeAll([
      { definition: definitionById('rock'), steps: [step] },
    ])

    expect(props).toHaveLength(3)
    expect(
      rng.calls.filter(([name]) => name === 'int' || name === 'range'),
    ).toEqual([
      ['int', 8, 12],
      ['range', 0.9, 1.6],
      ['int', 8, 12],
      ['range', 0.9, 1.6],
      ['int', 8, 12],
      ['range', 0.9, 1.6],
      ['int', 8, 12],
    ])
  })

  it('lays out the palisade rows from the legacy spacing and stops at the margin', () => {
    const occupancy = createStripOccupancy()
    const rng = createScriptedRng({
      ints: [2, 2, 2, 2, 2, 2],
      chances: [true, true, true, true, true, true],
    })
    const placer = createPlacer({ occupancy, rng })

    const props = placer.placeAll([entryOf('palisade')])

    expect(rng.calls.filter(([name]) => name === 'chance')).toHaveLength(6)
    expect(rng.calls.filter(([name]) => name === 'int')).toHaveLength(6)
    expect(props).toHaveLength(12)
    for (const prop of props) {
      expect(Math.abs(prop.position.x)).toBeLessThanOrEqual(
        WORLD_HALF_EXTENT - 4,
      )
      expect(Math.abs(prop.position.z)).toBeLessThanOrEqual(
        WORLD_HALF_EXTENT - 4,
      )
    }
    // The second palisade of a row sits one spacing (3.3) further along X.
    expect(props[1].position.x - props[0].position.x).toBeCloseTo(3.3)
    expect(props[1].position.z).toBe(props[0].position.z)
    // Each row starts on the next free tile (the legacy `takeSpot` cursor).
    expect(props[2].position.x - props[0].position.x).toBe(TILE_SIZE)
    // A row that would cross the margin is cut short.
    const edge = createStripOccupancy()
    for (let j = 30; j <= 33; j++) {
      for (let i = 8; i <= 60; i++) {
        if (i < 58) edge[j * MAP_SIZE + i] = OCCUPANCY.STRUCTURE
      }
    }
    const edgePlacer = createPlacer({
      occupancy: edge,
      rng: createScriptedRng({
        ints: [3, 3, 3, 3, 3, 3],
        chances: [true, true, true, true, true, true],
      }),
    })
    const clamped = edgePlacer.placeAll([entryOf('palisade')])
    expect(clamped.length).toBeGreaterThan(0)
    for (const prop of clamped) {
      expect(Math.abs(prop.position.x)).toBeLessThanOrEqual(
        WORLD_HALF_EXTENT - 4,
      )
    }
  })

  it('orients the palisades across the row when alongX is false', () => {
    const occupancy = createStripOccupancy()
    const rng = createScriptedRng({
      ints: [2, 2, 2, 2, 2, 2],
      chances: [false, false, false, false, false, false],
    })
    const props = createPlacer({ occupancy, rng }).placeAll([
      entryOf('palisade'),
    ])

    expect(props).toHaveLength(12)
    expect(props[0].dimensions).toEqual({
      width: 0.45,
      height: 2.3,
      depth: 3.2,
    })
    expect(props[1].position.z - props[0].position.z).toBeCloseTo(3.3)
    expect(props[1].position.x).toBe(props[0].position.x)
  })

  it('places the road lamps and the plaza ring like the legacy loops', () => {
    const props = createPlacer().placeAll([entryOf('lamp')])

    const road = props.filter((prop) => prop.position.z === -4.6)
    expect(road).toHaveLength(6)
    const expectedRoad = [-26, -17, -8, 1, 10, 19].map(
      (i) => (i + 0.5 - MAP_SIZE / 2) * TILE_SIZE,
    )
    expect(road.map((prop) => prop.position.x)).toEqual(
      expectedRoad.map((value) => value + 3.6),
    )

    const ring = props.slice(-4)
    for (const [index, prop] of ring.entries()) {
      const angle = index * (Math.PI / 2) + Math.PI / 4
      expect(prop.position.x).toBeCloseTo(Math.cos(angle) * 7.5)
      expect(prop.position.z).toBeCloseTo(Math.sin(angle) * 7.5)
    }
  })

  it('attaches the crates collected during the building roll', () => {
    const pending = [
      { source: 'prop-stash', definitionId: 'crate', x: 4.5, z: -2, size: 1.4 },
      { source: 'other', definitionId: 'crate', x: 9, z: 9, size: 1.4 },
      { source: 'prop-stash', definitionId: 'barrel', x: 1, z: 1, size: 1 },
      { source: 'prop-stash', definitionId: 'crate', x: -3, z: 6, size: 1.4 },
    ]
    const props = createPlacer().placeAll(
      [
        {
          definition: definitionById('crate'),
          steps: readPropSteps(definitionById('crate')).filter(
            (step) => step.pattern === 'attached',
          ),
        },
      ],
      pending,
    )

    // Only the `attached` step: nothing else runs.
    expect(props.map((prop) => prop.position)).toEqual([
      { x: 4.5, y: 0, z: -2 },
      { x: -3, y: 0, z: 6 },
    ])
    expect(props.every((prop) => prop.definitionId === 'crate')).toBe(true)
    expect(props.every((prop) => prop.dimensions.width === 1.4)).toBe(true)
  })

  it('hands the crate companion its own legacy offsets and size', () => {
    const occupancy = createOccupancy()
    const rng = createScriptedRng({
      ints: [1, 1],
      ranges: [1.4, 2.1, 0.5, 1.3],
      chances: [true],
    })
    const placer = createPlacer({ occupancy, rng })
    const step = {
      order: 6,
      pattern: 'free-spot',
      minRadius: 0,
      count: { min: 1, max: 1 },
      size: { min: 1.25, max: 1.6 },
      companion: {
        chance: 0.45,
        offsetX: { min: 1.9, max: 2.3 },
        offsetZ: { min: -1.6, max: 1.6 },
        size: { min: 1.1, max: 1.45 },
        margin: 4,
      },
    } as PropStep

    const props = placer.placeAll([
      { definition: definitionById('crate'), steps: [step] },
    ])

    expect(props).toHaveLength(2)
    expect(props[0].dimensions.width).toBeCloseTo(1.4)
    expect(props[1].dimensions.width).toBeCloseTo(1.3)
    expect(props[1].position.x - props[0].position.x).toBeCloseTo(2.1)
    expect(props[1].position.z - props[0].position.z).toBeCloseTo(0.5)
    expect(rng.calls.filter(([name]) => name === 'chance')).toEqual([
      ['chance', 0.45],
    ])
  })

  it('drops the crate companion that would fall outside the margin', () => {
    const occupancy = createOccupancy()
    const rng = createScriptedRng({
      ranges: [1.4, 200, 0.1],
      chances: [true],
    })
    const placer = createPlacer({ occupancy, rng })
    const step = {
      order: 6,
      pattern: 'free-spot',
      minRadius: 0,
      count: { min: 1, max: 1 },
      companion: {
        chance: 0.45,
        offsetX: { min: 1.9, max: 2.3 },
        offsetZ: { min: -1.6, max: 1.6 },
        size: { min: 1.1, max: 1.45 },
        margin: 4,
      },
    } as PropStep

    const props = placer.placeAll([
      { definition: definitionById('crate'), steps: [step] },
    ])

    // The companion is rejected before its size is drawn.
    expect(props).toHaveLength(1)
    expect(rng.calls.filter(([name]) => name === 'range')).toEqual([
      ['range', 1.9, 2.3],
      ['range', -1.6, 1.6],
    ])
  })

  it('derives prop instance ids from the definition, the seed, the theme and the position', () => {
    const props = createPlacer().placeAll([entryOf('container')])

    expect(props.length).toBeGreaterThan(0)
    for (const prop of props) {
      const x = String(Number(prop.position.x.toFixed(4)))
      const z = String(Number(prop.position.z.toFixed(4)))
      expect(prop.id).toBe(`container-${SEED_HEX}-${THEME_ID}-${x}-${z}`)
      expect(prop.adaptation).toBeUndefined()
    }
  })

  it('keeps a variant in the metadata of the containers only', () => {
    const occupancy = createOccupancy()
    const rng = createScriptedRng({
      chances: [true, false, true],
      picks: [0, 2, 3],
    })
    const placer = createPlacer({ occupancy, rng })

    const props = placer.placeAll([entryOf('container')])

    expect(props).toHaveLength(3)
    expect(props.map((prop) => prop.metadata.variant)).toEqual([0, 2, 3])
    expect(props.map((prop) => prop.metadata.legacyKind)).toEqual([
      'container',
      'container',
      'container',
    ])
    expect(props[0].metadata).not.toBe(definitionById('container').metadata)
  })

  it('builds the legacy collider of every prop', () => {
    const props = createPlacer().placeAll(allEntries(), [
      { source: 'prop-stash', definitionId: 'crate', x: 2, z: 3, size: 1.4 },
    ])

    for (const prop of props) {
      const definition = definitionById(prop.definitionId)
      expect(prop.colliders).toHaveLength(1)
      const [collider] = prop.colliders
      expect(collider.kind).toBe(definition.collision.kind)
      expect(collider.map).toBe(definition.collision.map)
      expect(collider.solid).toBe(true)
      expect(collider.alive).toBe(true)
      expect(collider.structureId).toBe(prop.id)
      expect(collider.miny).toBe(0)
      expect(collider.maxy).toBeCloseTo(prop.dimensions.height)
      expect(collider.minx).toBeCloseTo(
        prop.position.x - prop.dimensions.width / 2,
      )
      expect(collider.maxx).toBeCloseTo(
        prop.position.x + prop.dimensions.width / 2,
      )
      expect(collider.minz).toBeCloseTo(
        prop.position.z - prop.dimensions.depth / 2,
      )
      expect(collider.maxz).toBeCloseTo(
        prop.position.z + prop.dimensions.depth / 2,
      )
      const destructibility = definition.destructibility ?? {
        destructible: false,
        maxHp: 0,
        score: 0,
      }
      expect(collider.destructible).toBe(destructibility.destructible)
      expect(collider.hp).toBe(destructibility.maxHp)
      expect(collider.maxhp).toBe(destructibility.maxHp)
      expect(collider.score).toBe(destructibility.score)
      expect(collider.explosive).toBe(definition.explosive === true)
    }
  })

  it('scales the rock and sizes the crate from their legacy ranges', () => {
    const occupancy = createOccupancy()
    const rng = createScriptedRng({
      ints: [1, 1, 1, 1],
      ranges: [1.2, 1.5],
    })
    const placer = createPlacer({ occupancy, rng })

    const rock = placer
      .placeAll([entryOf('rock')])
      .filter((prop) => prop.definitionId === 'rock')
    const crate = placer
      .placeAll([entryOf('crate')], [])
      .filter((prop) => prop.definitionId === 'crate')

    for (const prop of rock) {
      expect(prop.dimensions.width).toBeCloseTo(1.7 * 1.2)
      expect(prop.dimensions.height).toBeCloseTo(1.2 * 1.2)
      expect(prop.dimensions.depth).toBeCloseTo(1.7 * 1.2)
    }
    expect(crate[0].dimensions).toEqual({
      width: 1.5,
      height: 1.5,
      depth: 1.5,
    })
  })

  it('marks nothing else than the free-spot tiles on the occupancy grid', () => {
    const occupancy = createOccupancy()
    const placer = createPlacer({ occupancy, rng: new SeededRandom(3) })

    const props = placer.placeAll([entryOf('container'), entryOf('rock')])

    let marked = 0
    for (const cell of occupancy) {
      if (cell === OCCUPANCY.ACCESSORY) marked += 1
    }
    expect(marked).toBe(
      props.filter((prop) => prop.definitionId !== 'lamp').length,
    )
  })
})
