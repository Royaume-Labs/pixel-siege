import { readFileSync } from 'node:fs'
import type { Collider } from './collision/collider.ts'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { THEMES } from '../data/themes.ts'
import { createLegacyStructureRegistry } from './structures/legacy-buildings.ts'
import {
  MINIMAP_BACKGROUND,
  MINIMAP_COLORS,
  MINIMAP_MIN_FOOTPRINT_PX,
  MINIMAP_PLAZA_SIZE,
  MINIMAP_ROAD_TILES,
  MINIMAP_SIZE,
  createMinimapData,
  minimapLength,
  worldToMinimap,
} from './minimap-data.ts'
import { TILE_SIZE, WORLD_HALF_EXTENT } from './world-constants.ts'
import { World } from './world.ts'
import { WorldGenerator } from './world-generator.ts'

const legacyW2m = (value: number) =>
  ((value + WORLD_HALF_EXTENT) / (WORLD_HALF_EXTENT * 2)) * 128

function mapCollider(overrides: object = {}) {
  return {
    kind: 'wall',
    map: true,
    alive: true,
    solid: true,
    structureId: 'house-1',
    minx: -10,
    maxx: -6,
    miny: 0,
    maxy: 3,
    minz: -4,
    maxz: 0,
    ...overrides,
  }
}

function createWorld(seed: string | null = 'ROYAUME') {
  const world = new World({
    generator: new WorldGenerator({
      registry: createLegacyStructureRegistry(),
    }),
  })
  if (seed !== null) world.regenerate(seed)
  return world
}

describe('minimap projection', () => {
  it('matches the legacy w2m formula on the corners and arbitrary points', () => {
    expect(worldToMinimap(-WORLD_HALF_EXTENT)).toBe(0)
    expect(worldToMinimap(0)).toBe(64)
    expect(worldToMinimap(WORLD_HALF_EXTENT)).toBe(MINIMAP_SIZE)
    for (const value of [-77.3, -12.5, 0.125, 41.9, 79]) {
      expect(worldToMinimap(value)).toBe(legacyW2m(value))
    }
  })

  it('projects world lengths with the same scale', () => {
    expect(minimapLength(0)).toBe(0)
    expect(minimapLength(WORLD_HALF_EXTENT * 2)).toBe(MINIMAP_SIZE)
    expect(minimapLength(TILE_SIZE)).toBe(legacyW2m(TILE_SIZE) - 64)
    expect(minimapLength(MINIMAP_ROAD_TILES * TILE_SIZE)).toBeCloseTo(10, 12)
  })
})

describe('createMinimapData', () => {
  const theme = { id: 'test', road: '#35313b' }

  it('builds roads, plaza and markers in minimap pixels', () => {
    const snapshot = createMinimapData({
      colliders: [],
      theme,
      spawn: { x: 0, z: 0 },
      keyLocations: [{ id: 'plaza', x: 0, z: 0 }],
      chestSpots: [{ x: 8, z: -8, inside: true }],
      enemySpawnCandidates: [{ x: -16, z: 16 }],
    })

    expect(snapshot.size).toBe(128)
    expect(snapshot.halfExtent).toBe(WORLD_HALF_EXTENT)
    expect(snapshot.background).toBe(MINIMAP_BACKGROUND)
    expect(snapshot.road.color).toBe('#35313b')
    expect(snapshot.road.tiles).toBe(MINIMAP_ROAD_TILES)
    expect(snapshot.road.worldWidth).toBe(MINIMAP_ROAD_TILES * TILE_SIZE)
    expect(snapshot.road.minimapWidth).toBeCloseTo(10, 12)
    expect(snapshot.road.segments).toHaveLength(2)
    expect(snapshot.road.segments[0]).toEqual({
      x: 0,
      y: 59,
      width: 128,
      height: 10,
    })
    expect(snapshot.road.segments[1]).toEqual({
      x: 59,
      y: 0,
      width: 10,
      height: 128,
    })

    const plazaSide = minimapLength(MINIMAP_PLAZA_SIZE)
    expect(snapshot.plaza!.width).toBeCloseTo(plazaSide, 12)
    expect(snapshot.plaza!.height).toBeCloseTo(plazaSide, 12)
    expect(snapshot.plaza!.x).toBeCloseTo(64 - plazaSide / 2, 12)
    expect(snapshot.plaza!.y).toBeCloseTo(64 - plazaSide / 2, 12)

    expect(snapshot.spawn).toEqual({ x: 64, y: 64 })
    expect(snapshot.keyLocations).toEqual([{ id: 'plaza', x: 64, y: 64 }])
    expect(snapshot.chestSpots).toEqual([
      { x: worldToMinimap(8), y: worldToMinimap(-8), inside: true },
    ])
    expect(snapshot.enemySpawnCandidates).toEqual([
      { x: worldToMinimap(-16), y: worldToMinimap(16) },
    ])
    expect(Object.isFrozen(snapshot)).toBe(true)
    expect(Object.isFrozen(snapshot.road)).toBe(true)
    expect(Object.isFrozen(snapshot.footprints)).toBe(true)
  })

  it('keeps alive mapped colliders and drops borders, dead and unmapped ones', () => {
    const colliders = [
      mapCollider({ minx: -10, maxx: -6 }),
      mapCollider({ kind: 'roof', structureId: 'house-1' }),
      mapCollider({ kind: 'prop', structureId: null, map: true }),
      mapCollider({ kind: 'border', structureId: null }),
      mapCollider({ alive: false }),
      mapCollider({ map: false }),
    ]
    const snapshot = createMinimapData({ colliders, theme })

    expect(snapshot.footprints).toHaveLength(3)
    expect(snapshot.footprints.map((entry) => entry.kind)).toEqual([
      'wall',
      'roof',
      'prop',
    ])
    expect(snapshot.footprints[0]).toEqual({
      kind: 'wall',
      group: 'wall',
      color: MINIMAP_COLORS.wall,
      structureId: 'house-1',
      x: worldToMinimap(-10),
      y: worldToMinimap(-4),
      width: worldToMinimap(-6) - worldToMinimap(-10),
      height: worldToMinimap(0) - worldToMinimap(-4),
    })
    expect(snapshot.footprints[1].group).toBe('roof')
    expect(snapshot.footprints[1].color).toBe(MINIMAP_COLORS.roof)
    expect(snapshot.footprints[2].group).toBe('prop')
    expect(snapshot.footprints[2].color).toBe(MINIMAP_COLORS.prop)
    expect(snapshot.footprints[2].structureId).toBeNull()
    expect('minx' in snapshot.footprints[0]).toBe(false)
  })

  it('enforces the legacy 1 px minimum on both axes', () => {
    const snapshot = createMinimapData({
      colliders: [mapCollider({ minx: 0, maxx: 0, minz: 0, maxz: 0 })],
    })
    expect(snapshot.footprints[0]).toMatchObject({
      x: 64,
      y: 64,
      width: MINIMAP_MIN_FOOTPRINT_PX,
      height: MINIMAP_MIN_FOOTPRINT_PX,
    })
  })
})

describe('World minimap data', () => {
  it('is null before generation and after dispose', () => {
    const world = createWorld(null)
    expect(world.minimap).toBeNull()
    world.regenerate('ROYAUME')
    expect(world.minimap).not.toBeNull()
    world.dispose()
    expect(world.minimap).toBeNull()
  })

  it('is deterministic and matches a fresh world on the same seed', () => {
    const first = createWorld('ROYAUME')
    const second = createWorld('ROYAUME')
    expect(first.minimap).toEqual(second.minimap)
    expect(first.minimap!.footprints.length).toBeGreaterThan(0)

    const fresh = first.minimap
    first.regenerate('PIXEL')
    expect(first.minimap).not.toEqual(fresh)
    first.regenerate('ROYAUME')
    expect(first.minimap).toEqual(second.minimap)
  })

  it('includes generated footprints, roads, theme colour and markers', () => {
    const world = createWorld('ROYAUME')
    const snapshot = world.minimap
    expect(snapshot!.road.color).toBe(world.theme!.road)
    expect(snapshot!.footprints.length).toBeGreaterThan(0)
    expect(
      snapshot!.footprints.every(
        (entry: { kind: string }) => entry.kind !== 'border',
      ),
    ).toBe(true)
    expect(
      snapshot!.footprints.filter(
        (entry: { group: string }) => entry.group === 'wall',
      ).length,
    ).toBeGreaterThan(0)
    expect(snapshot!.spawn).toEqual({
      x: worldToMinimap(world.spawn.x),
      y: worldToMinimap(world.spawn.z),
    })
    expect(snapshot!.keyLocations.map((entry) => entry.id)).toEqual(['plaza'])
    expect(snapshot!.chestSpots).toHaveLength(world.chestSpots.length)
    expect(snapshot!.enemySpawnCandidates).toHaveLength(
      world.enemySpawnCandidates.length,
    )
    expect(Object.isFrozen(snapshot!.footprints[0])).toBe(true)
    expect(Object.isFrozen(snapshot!.chestSpots[0])).toBe(true)
  })

  it('rebuilds when colliders or structures change at runtime', () => {
    const world = createWorld('ROYAUME')
    const before = world.minimap
    const building = world.buildings[0]
    expect(
      before!.footprints.some((entry) => entry.structureId === building.id),
    ).toBe(true)

    world.removeStructure(building)
    const afterRemove = world.minimap
    expect(afterRemove).not.toBe(before)
    expect(
      afterRemove!.footprints.some(
        (entry) => entry.structureId === building.id,
      ),
    ).toBe(false)

    const extra = mapCollider({
      structureId: null,
      minx: 0,
      maxx: 2,
      minz: 0,
      maxz: 2,
    })
    world.addCollider(extra as Collider)
    const afterAdd = world.minimap
    expect(afterAdd).not.toBe(afterRemove)
    expect(afterAdd!.footprints).toHaveLength(
      afterRemove!.footprints.length + 1,
    )

    world.removeCollider(extra as Collider)
    expect(world.minimap!.footprints).toHaveLength(
      afterRemove!.footprints.length,
    )
  })

  it('keeps no reference to previous colliders or structures', () => {
    const world = createWorld('ROYAUME')
    const previous = world.minimap
    const previousSnapshot = JSON.stringify(previous)
    world.regenerate('NEON')
    expect(world.minimap).not.toBe(previous)
    expect(JSON.stringify(previous)).toBe(previousSnapshot)
    expect(world.minimap).not.toBe(previous)

    const afterDispose = world.minimap
    world.dispose()
    expect(afterDispose).not.toBeNull()
    expect(world.minimap).toBeNull()
  })

  it('stays free of Three.js, the DOM and React', () => {
    const source = readFileSync(
      fileURLToPath(new URL('./minimap-data.ts', import.meta.url)),
      'utf8',
    )
    expect(source).not.toMatch(/from\s+['"]three['"]/)
    expect(source).not.toMatch(/from\s+['"]react['"]/)
    expect(source).not.toMatch(/\b(document|window|canvas)\./)
  })

  it('uses the theme road colour from the data layer', () => {
    const world = createWorld('ROYAUME')
    const theme = THEMES.find((entry) => entry.id === world.theme!.id)
    expect(world.minimap!.road.color).toBe(theme!.road)
  })
})
