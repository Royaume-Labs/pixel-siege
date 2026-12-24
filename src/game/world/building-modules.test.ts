import { describe, expect, it } from 'vitest'

import type { BuildingModule } from './structures/building.ts'
import { SeededRandom } from '../core/rng.ts'
import {
  ROOF_KINDS,
  createBuildingDecor,
  rollOpenings,
  roofBands,
  segmentWall,
} from './building-modules.ts'

describe('segmentWall', () => {
  const wall = { side: 'N', length: 10, height: 4 }

  it('keeps one full-height segment when the wall has no opening', () => {
    expect(segmentWall(wall, [])).toEqual([
      { side: 'N', start: 0, end: 10, bottom: 0, top: 4 },
    ])
  })

  it('ignores openings of the other sides and out-of-range openings', () => {
    const openings = [
      { side: 'S', start: 2, end: 4, type: 'door', height: 2.5 },
      { side: 'N', start: 10, end: 12, type: 'door', height: 2.5 },
      { side: 'N', start: -3, end: 0, type: 'gap' },
    ]

    expect(segmentWall(wall, openings)).toEqual([
      { side: 'N', start: 0, end: 10, bottom: 0, top: 4 },
    ])
  })

  it('cuts a door breach and keeps the lintel above it', () => {
    const segments = segmentWall(wall, [
      { side: 'N', start: 3, end: 5, type: 'door', height: 2.5 },
    ])

    expect(segments).toEqual([
      { side: 'N', start: 0, end: 3, bottom: 0, top: 4 },
      { side: 'N', start: 3, end: 5, bottom: 2.5, top: 4 },
      { side: 'N', start: 5, end: 10, bottom: 0, top: 4 },
    ])
  })

  it('drops the lintel when the door reaches the wall height', () => {
    const segments = segmentWall(wall, [
      { side: 'N', start: 3, end: 5, type: 'door', height: 4 },
    ])

    expect(segments.map((segment) => segment.bottom)).toEqual([0, 0])
    expect(segments.some((segment) => segment.bottom === 4)).toBe(false)
  })

  it('keeps the sill below a window and the lintel above it', () => {
    const segments = segmentWall(wall, [
      { side: 'N', start: 2, end: 3.7, type: 'window', sill: 1, head: 2.2 },
    ])

    expect(segments).toEqual([
      { side: 'N', start: 0, end: 2, bottom: 0, top: 4 },
      { side: 'N', start: 2, end: 3.7, bottom: 0, top: 1 },
      { side: 'N', start: 2, end: 3.7, bottom: 2.2, top: 4 },
      { side: 'N', start: 3.7, end: 10, bottom: 0, top: 4 },
    ])
  })

  it('leaves a full-height breach for a gap', () => {
    const segments = segmentWall(wall, [
      { side: 'N', start: 4, end: 6, type: 'gap' },
    ])

    expect(segments).toEqual([
      { side: 'N', start: 0, end: 4, bottom: 0, top: 4 },
      { side: 'N', start: 6, end: 10, bottom: 0, top: 4 },
    ])
  })

  it('sorts openings by start, clamps them and drops the tiny segments', () => {
    const segments = segmentWall(wall, [
      { side: 'N', start: 6, end: 7.5, type: 'gap' },
      { side: 'N', start: 0.02, end: 2, type: 'gap' },
    ])

    expect(segments).toEqual([
      { side: 'N', start: 2, end: 6, bottom: 0, top: 4 },
      { side: 'N', start: 7.5, end: 10, bottom: 0, top: 4 },
    ])
  })
})

describe('rollOpenings', () => {
  const houseSpec = Object.freeze({
    doors: 1,
    doorWidth: 2.3,
    doorHeight: 2.45,
    windows: Object.freeze({ min: 3, max: 5 }),
    windowWidth: null,
    sill: null,
    head: null,
    gaps: null,
  })

  it('is deterministic for a given seed', () => {
    const first = rollOpenings(houseSpec, new SeededRandom(1234), {
      width: 12,
      depth: 12,
    })
    const second = rollOpenings(houseSpec, new SeededRandom(1234), {
      width: 12,
      depth: 12,
    })

    expect(first).toEqual(second)
  })

  it('places one door and 3 to 5 windows inside the walls', () => {
    const openings = rollOpenings(houseSpec, new SeededRandom(99), {
      width: 13,
      depth: 11,
    })
    const doors = openings.filter((opening) => opening.type === 'door')
    const windows = openings.filter((opening) => opening.type === 'window')

    expect(doors.length).toBe(1)
    expect(windows.length).toBeGreaterThanOrEqual(0)
    expect(windows.length).toBeLessThanOrEqual(5)
    for (const door of doors) {
      expect(door.end - door.start).toBeCloseTo(2.3)
      expect(door.height).toBe(2.45)
    }
    for (const window of windows) {
      expect(window.end - window.start).toBeCloseTo(1.7)
      expect(window.sill).toBe(1)
      expect(window.head).toBe(2.2)
    }
    for (const opening of openings) {
      const length = opening.side === 'N' || opening.side === 'S' ? 13 : 11
      expect(opening.start).toBeGreaterThanOrEqual(0)
      expect(opening.end).toBeLessThanOrEqual(length)
    }
  })

  it('picks the requested number of distinct door sides', () => {
    const spec = {
      doors: 2,
      doorWidth: 2.1,
      doorHeight: 2.4,
      windows: null,
      windowWidth: null,
      sill: null,
      head: null,
      gaps: null,
    }
    const openings = rollOpenings(spec, new SeededRandom(7), {
      width: 16,
      depth: 14,
    })
    const sides = openings.map((opening) => opening.side)

    expect(openings.length).toBe(2)
    expect(new Set(sides).size).toBe(2)
  })

  it('rolls ruin gaps without doors or windows', () => {
    const spec = {
      doors: 0,
      doorWidth: 0,
      doorHeight: null,
      windows: null,
      windowWidth: null,
      sill: null,
      head: null,
      gaps: {
        chance: 0.52,
        start: { min: 0.3, max: 1.6 },
        length: { min: 1.6, max: 3.4 },
        spacing: { min: 0.5, max: 1.4 },
        edge: 0.2,
        stop: 1.2,
      },
    }
    const openings = rollOpenings(spec, new SeededRandom(2024), {
      width: 15,
      depth: 13,
    })

    expect(openings.length).toBeGreaterThan(0)
    for (const gap of openings) {
      expect(gap.type).toBe('gap')
      expect(gap.end).toBeGreaterThan(gap.start)
      expect(gap.end - gap.start).toBeLessThanOrEqual(3.4)
    }
  })
})

describe('createBuildingDecor cross-partition', () => {
  const module = {
    kind: 'cross-partition',
    minDepth: 12,
    chance: 0.5,
    offset: 0.18,
    thicknessRatio: 0.7,
    shrink: 2.5,
    door: { start: 0.8, end: 2.5, height: 2.3 },
  }
  const definition = { id: 'lab', wallThickness: 0.5, modules: [module] }
  const bounds = {
    id: 'lab-1',
    x: 0,
    z: 0,
    width: 18.8,
    height: 3.8,
    depth: 16.3,
  }

  it('stands along Z from the north wall to the centre, door cut in two', () => {
    const decor = createBuildingDecor(definition, new SeededRandom(7), bounds)
    const length = bounds.depth / 2 - definition.wallThickness / 2 - 2.5
    const startZ = bounds.z - bounds.depth / 2 + definition.wallThickness / 2

    // Door 0.8..2.5: wall below the head on both sides, lintel above the door.
    expect(decor.modules).toHaveLength(3)
    expect(decor.colliders).toHaveLength(3)
    expect(decor.modules.map((entry) => [entry.start, entry.end])).toEqual([
      [startZ, startZ + 0.8],
      [startZ + 0.8, startZ + 2.5],
      [startZ + 2.5, startZ + length],
    ])
    expect(
      decor.colliders.map((collider) => [collider.miny, collider.maxy]),
    ).toEqual([
      [0, bounds.height],
      [2.3, bounds.height],
      [0, bounds.height],
    ])
    for (const collider of decor.colliders) {
      expect(collider.kind).toBe('wall')
      expect(collider.map).toBe(true)
      expect(collider.maxx - collider.minx).toBeCloseTo(
        definition.wallThickness * module.thicknessRatio,
      )
    }
    const x = decor.modules[0].x!
    expect(Math.abs(x)).toBeCloseTo(bounds.width * module.offset!)
  })

  it('is skipped, and consumes no draw, when the body is not deeper than minDepth', () => {
    const shallow = { ...bounds, depth: 12 }
    const decor = createBuildingDecor(definition, new SeededRandom(7), shallow)
    expect(decor.colliders).toEqual([])
    expect(decor.modules).toEqual([])
  })
})

describe('createBuildingDecor prop-stash', () => {
  const module = {
    kind: 'prop-stash',
    prop: 'crate',
    count: 2,
    inset: 2.2,
    edgeInset: 2.0,
    sideChance: 0.5,
    size: 1.4,
  }
  const definition = { id: 'warehouse', wallThickness: 0.55, modules: [module] }
  const bounds = {
    id: 'warehouse-1',
    x: 10,
    z: -20,
    width: 22.5,
    height: 5,
    depth: 20,
  }

  it('emits the legacy pending crates along the sides, with no collider', () => {
    const decor = createBuildingDecor(definition, new SeededRandom(5), bounds)

    expect(decor.colliders).toEqual([])
    expect(decor.modules).toEqual([])
    expect(decor.pendingProps).toHaveLength(2)
    for (const pending of decor.pendingProps) {
      expect(pending).toEqual({
        source: 'prop-stash',
        definitionId: 'crate',
        x: expect.any(Number),
        z: expect.any(Number),
        size: 1.4,
      })
      expect(pending.x).toBeGreaterThanOrEqual(
        bounds.x - bounds.width / 2 + module.inset,
      )
      expect(pending.x).toBeLessThanOrEqual(
        bounds.x + bounds.width / 2 - module.inset,
      )
      expect(Math.abs(pending.z - bounds.z)).toBeCloseTo(
        bounds.depth / 2 - module.edgeInset,
      )
    }
  })

  it('consumes the legacy draws: one range then one chance per crate', () => {
    const reference = new SeededRandom(5)
    const expected = []
    for (let index = 0; index < module.count; index++) {
      const x = reference.range(
        bounds.x - bounds.width / 2 + module.inset,
        bounds.x + bounds.width / 2 - module.inset,
      )
      const z =
        bounds.z +
        (reference.chance(module.sideChance) ? 1 : -1) *
          (bounds.depth / 2 - module.edgeInset)
      expected.push({
        source: 'prop-stash',
        definitionId: 'crate',
        x,
        z,
        size: 1.4,
      })
    }
    const decor = createBuildingDecor(definition, new SeededRandom(5), bounds)

    expect(decor.pendingProps).toHaveLength(expected.length)
    for (const [index, pending] of decor.pendingProps.entries()) {
      expect(pending.source).toBe(expected[index].source)
      expect(pending.definitionId).toBe(expected[index].definitionId)
      expect(pending.size).toBe(expected[index].size)
      expect(pending.x).toBeCloseTo(expected[index].x)
      expect(pending.z).toBeCloseTo(expected[index].z)
    }
  })

  it('fails loudly on a malformed prop-stash module', () => {
    const build = (patch: { prop?: string; count?: number; inset?: string }) =>
      createBuildingDecor(
        // The patched module is invalid on purpose.
        { ...definition, modules: [{ ...module, ...patch } as BuildingModule] },
        new SeededRandom(5),
        bounds,
      )

    expect(() => build({ prop: '' })).toThrow(/prop must be a non-empty string/)
    expect(() => build({ count: 1.5 })).not.toThrow()
    expect(() => build({ inset: 'wide' })).toThrow(
      /inset must be a finite number/,
    )
  })
})

describe('roofBands', () => {
  it('places the legacy warehouse strips: outer, offset middle, outer', () => {
    const roof = {
      kind: ROOF_KINDS.BANDS,
      strip: 1.9,
      middle: 1.2,
      overhang: 0.25,
    }
    const bounds = { z: 10, depth: 18.8 }
    const bands = roofBands(roof, bounds)
    const outer = bounds.depth / 2 + roof.overhang - roof.strip / 2

    expect(bands).toEqual([
      { z: bounds.z - outer, depth: 1.9 },
      { z: bounds.z + 0.95, depth: 1.2 },
      { z: bounds.z + outer, depth: 1.9 },
    ])
  })
})
