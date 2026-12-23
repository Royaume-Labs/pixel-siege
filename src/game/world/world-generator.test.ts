import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { hashSeed } from '../core/rng.ts'
import { THEMES } from '../data/themes.ts'
import { Building } from './structures/building.ts'
import { Prop } from './structures/prop.ts'
import { createLegacyStructureRegistry } from './structures/legacy-buildings.ts'
import { StructureRegistry } from './structures/structure-registry.ts'
import {
  MAP_SIZE,
  OCCUPANCY,
  STRUCTURE_CATEGORIES,
  TILE_SIZE,
  WORLD_BORDER,
  WORLD_HALF_EXTENT,
} from './world-constants.ts'
import { isFreeSpot } from './spawn-manager.ts'
import { World } from './world.ts'
import {
  WORLD_KEY_LOCATIONS,
  WorldGenerator,
  drawPoolFor,
  themeForSeed,
} from './world-generator.ts'

const LEGACY_IDS = new Set([
  'house',
  'warehouse',
  'lab',
  'bunker',
  'ruin',
  'tower',
])

const LEGACY_PROP_IDS = new Set([
  'container',
  'rock',
  'tree',
  'palisade',
  'barrel',
  'crate',
  'lamp',
])

/** Buildings of a generation (the legacy accessory props are excluded). */
const buildingsOf = (generation: object) =>
  generation.structures.filter((structure: any) => structure instanceof Building)

/** Legacy accessory props of a generation. */
const propsOf = (generation: object) =>
  generation.structures.filter((structure: any) => structure instanceof Prop)

const SEEDS = [
  'ROYAUME',
  'PIXEL',
  'SIEGE',
  'ALPHA',
  'BETA',
  'GAMMA',
  'DELTA',
  'OMEGA',
  'NEON',
  'BOREAL',
  'TOXIC',
  'DESERT',
  'SEED-0',
  'SEED-1',
  'SEED-2',
  'SEED-3',
  'SEED-4',
  'SEED-5',
  'SEED-6',
  'SEED-7',
]

const cellIndex = (i: number, j: number) => j * MAP_SIZE + i

function tileRect(structure: { position: any; footprint: any }) {
  const { position, footprint } = structure
  const width = Math.round(footprint.width / TILE_SIZE)
  const depth = Math.round(footprint.depth / TILE_SIZE)
  const i0 = Math.round(
    (position.x - footprint.width / 2) / TILE_SIZE + MAP_SIZE / 2,
  )
  const j0 = Math.round(
    (position.z - footprint.depth / 2) / TILE_SIZE + MAP_SIZE / 2,
  )
  return { i0, j0, width, depth }
}

function snapshot(generation: object) {
  return {
    seedStr: generation.seedStr,
    seed: generation.seed,
    themeId: generation.theme.id,
    spawn: generation.spawn,
    keyLocations: generation.keyLocations,
    chestSpots: generation.chestSpots,
    colliders: generation.colliders,
    occupancy: Array.from(generation.occupancy),
    structures: generation.structures.map((structure: { id: any; definitionId: any; category: any; position: any; dimensions: any; footprint: any; colliders: any }) => ({
      id: structure.id,
      definitionId: structure.definitionId,
      category: structure.category,
      position: structure.position,
      dimensions: structure.dimensions,
      footprint: structure.footprint,
      colliders: structure.colliders,
    })),
  }
}

function createLegacyGenerator() {
  return new WorldGenerator({
    registry: createLegacyStructureRegistry(),
  })
}

function customDefinition(
  id: string,
  { placement = {}, weight = 1, themes = null, roof = null } = {},
) {
  const definition = {
    id,
    category: STRUCTURE_CATEGORIES.BUILDING,
    dimensions: { width: 8, height: 3, depth: 8 },
    footprint: { width: 10, depth: 10 },
    wallThickness: 0.5,
    generation: {
      weight,
      themes,
      placement: {
        tiles: { width: { min: 4, max: 4 }, depth: { min: 4, max: 4 } },
        height: { min: 3, max: 3 },
        inset: 0,
        clearance: 1,
        margin: 2,
        ...placement,
      },
    },
  }
  if (roof !== null) definition.structural = { roof }
  return definition
}

function createRegistry(...definitions) {
  const registry = new StructureRegistry()
  for (const definition of definitions) registry.register(definition)
  return registry
}

function expectValidLegacyPlacement(generation: object) {
  const { occupancy } = generation
  const structures = buildingsOf(generation)
  const rects = structures.map((structure: any) => ({
    structure,
    rect: tileRect(structure),
  }))

  let structureCells = 0
  for (const { structure, rect } of rects) {
    const { i0, j0, width, depth } = rect
    expect(structure.footprint.width).toBe(width * TILE_SIZE)
    expect(structure.footprint.depth).toBe(depth * TILE_SIZE)

    // Legacy border margin: two tiles stay free on every side.
    expect(i0).toBeGreaterThanOrEqual(2)
    expect(j0).toBeGreaterThanOrEqual(2)
    expect(i0 + width).toBeLessThanOrEqual(MAP_SIZE - 2)
    expect(j0 + depth).toBeLessThanOrEqual(MAP_SIZE - 2)

    for (let j = j0; j < j0 + depth; j++) {
      for (let i = i0; i < i0 + width; i++) {
        expect(occupancy[cellIndex(i, j)]).toBe(OCCUPANCY.STRUCTURE)
        structureCells += 1
      }
    }

    // Legacy `clearance: 1`: the one-tile halo holds no building. Accessory
    // props take the free tiles left around the buildings, so a halo tile is
    // either still free or consumed by a prop.
    for (let j = j0 - 1; j <= j0 + depth; j++) {
      for (let i = i0 - 1; i <= i0 + width; i++) {
        if (i >= i0 && i < i0 + width && j >= j0 && j < j0 + depth) continue
        expect([OCCUPANCY.FREE, OCCUPANCY.ACCESSORY]).toContain(
          occupancy[cellIndex(i, j)],
        )
      }
    }
  }

  // No two footprints overlap, not even on the same tile.
  for (let a = 0; a < rects.length; a++) {
    for (let b = a + 1; b < rects.length; b++) {
      const first = rects[a].rect
      const second = rects[b].rect
      const overlap =
        first.i0 < second.i0 + second.width &&
        second.i0 < first.i0 + first.width &&
        first.j0 < second.j0 + second.depth &&
        second.j0 < first.j0 + first.depth
      expect(overlap).toBe(false)
    }
  }

  // Every structure cell belongs to exactly one structure footprint.
  let markedCells = 0
  for (const cell of occupancy) {
    if (cell === OCCUPANCY.STRUCTURE) markedCells += 1
  }
  expect(markedCells).toBe(structureCells)

  // The road cross and the central plaza stay untouched road tiles.
  const centre = MAP_SIZE / 2
  for (let j = 0; j < MAP_SIZE; j++) {
    for (let i = 0; i < MAP_SIZE; i++) {
      const onRoad = Math.abs(i - centre) <= 3 || Math.abs(j - centre) <= 3
      const onPlaza = Math.abs(i - centre) <= 4 && Math.abs(j - centre) <= 4
      if (onRoad || onPlaza) {
        expect(occupancy[cellIndex(i, j)]).toBe(OCCUPANCY.ROAD)
      } else {
        expect(occupancy[cellIndex(i, j)]).not.toBe(OCCUPANCY.ROAD)
      }
    }
  }

  // Spawn and key locations are outside every footprint.
  const spawn = generation.spawn
  const keyLocations = generation.keyLocations
  expect(spawn).toEqual({ x: 0, z: 0 })
  expect(keyLocations).toEqual(WORLD_KEY_LOCATIONS)
  for (const structure of generation.structures) {
    const { position, footprint } = structure
    for (const point of [spawn, ...keyLocations]) {
      const inside =
        point.x > position.x - footprint.width / 2 &&
        point.x < position.x + footprint.width / 2 &&
        point.z > position.z - footprint.depth / 2 &&
        point.z < position.z + footprint.depth / 2
      expect(inside).toBe(false)
    }
  }
  for (const { rect } of rects) {
    expect(rect.i0 <= 32 && 32 < rect.i0 + rect.width).toBe(false)
    expect(rect.j0 <= 32 && 32 < rect.j0 + rect.depth).toBe(false)
  }
}

describe('WorldGenerator', () => {
  describe('determinism', () => {
    it('produces the exact same world for the same seed, ids and colliders included', () => {
      const generator = createLegacyGenerator()

      const first = generator.generate('ROYAUME')
      const second = generator.generate('ROYAUME')

      expect(snapshot(first)).toEqual(snapshot(second))
      expect(first.structures.length).toBeGreaterThan(0)
      expect(first.structures[0]).not.toBe(second.structures[0])
      expect(first.structures[0].colliders[0]).not.toBe(
        second.structures[0].colliders[0],
      )
    })

    it('produces different worlds for different seeds', () => {
      const generator = createLegacyGenerator()

      const first = snapshot(generator.generate('ROYAUME'))
      const second = snapshot(generator.generate('PIXEL'))

      expect(second).not.toEqual(first)
      expect(second.structures.map((entry: { id: any }) => entry.id)).not.toEqual(
        first.structures.map((entry: { id: any }) => entry.id),
      )
    })

    it('normalizes the seed like the legacy implementation', () => {
      const generator = createLegacyGenerator()

      expect(generator.generate('royaume').seedStr).toBe('ROYAUME')
      expect(generator.generate('  ').seedStr).toBe('  ')
      expect(generator.generate('').seedStr).toBe('ROYAUME')
      expect(generator.generate(undefined).seedStr).toBe('ROYAUME')
      expect(generator.generate(null).seedStr).toBe('ROYAUME')
      expect(generator.generate('abcdefghijklmnopqrstuvwxyz').seedStr).toBe(
        'ABCDEFGHIJKLMNOP',
      )

      expect(snapshot(generator.generate('royaume'))).toEqual(
        snapshot(generator.generate('ROYAUME')),
      )
    })

    it('selects the legacy theme with themeForSeed when none is forced', () => {
      const generator = createLegacyGenerator()
      const seed = hashSeed('ROYAUME')
      const generation = generator.generate('ROYAUME')

      expect(themeForSeed(seed)).toBe(THEMES[seed % THEMES.length])
      expect(generation.theme).toBe(themeForSeed(seed))
      expect(generation.seed).toBe(seed)
    })

    it('accepts a forced theme id', () => {
      const generator = createLegacyGenerator()
      const base = generator.generate('ROYAUME')
      const forced = generator.generate('ROYAUME', { theme: 'neon' })

      expect(forced.theme).toBe(THEMES.find((theme) => theme.id === 'neon'))
      expect(forced.seed).toBe(base.seed)
      expect(forced.seedStr).toBe(base.seedStr)
    })

    it('rejects an unknown or malformed theme', () => {
      const generator = createLegacyGenerator()

      expect(() => generator.generate('ROYAUME', { theme: 'nowhere' })).toThrow(
        RangeError,
      )
      expect(() => generator.generate('ROYAUME', { theme: 42 })).toThrow(
        TypeError,
      )
      expect(() => generator.generate('ROYAUME', { theme: '' })).toThrow(
        TypeError,
      )
      expect(() => generator.generate('ROYAUME', { gravity: 1 })).toThrow(
        /unknown field "gravity"/,
      )
    })

    it('never calls Math.random or Date.now in its source', () => {
      const source = readFileSync(
        fileURLToPath(new URL('./world-generator.ts', import.meta.url)),
        'utf8',
      )
      expect(source).not.toContain('Math.random')
      expect(source).not.toContain('Date.now')
    })
  })

  describe('legacy building pool', () => {
    it('places 9 to 12 legacy buildings and nothing but legacy buildings', () => {
      const generator = createLegacyGenerator()

      for (const seed of SEEDS) {
        const generation = generator.generate(seed)
        const buildings = buildingsOf(generation)
        expect(buildings.length).toBeGreaterThanOrEqual(9)
        expect(buildings.length).toBeLessThanOrEqual(12)
        expect(
          buildings.every((entry: { definitionId: string }) => LEGACY_IDS.has(entry.definitionId)),
        ).toBe(true)
        // Every other structure of the world is a legacy accessory prop.
        expect(buildings.length + propsOf(generation).length).toBe(
          generation.structures.length,
        )
        expect(
          propsOf(generation).every((entry: { definitionId: string }) =>
            LEGACY_PROP_IDS.has(entry.definitionId),
          ),
        ).toBe(true)
      }
    })

    it('derives instance ids from the seed, the theme and the tile position', () => {
      const generator = createLegacyGenerator()
      const generation = generator.generate('ROYAUME')
      const seedHex = generation.seed.toString(16).padStart(8, '0')

      const ids = buildingsOf(generation).map((structure: { id: any; definitionId: any }) => {
        const { i0, j0 } = tileRect(structure)
        expect(structure.id).toBe(
          `${structure.definitionId}-${seedHex}-${generation.theme.id}-${i0}-${j0}`,
        )
        return structure.id
      })
      expect(new Set(ids).size).toBe(ids.length)

      const again = generator.generate('ROYAUME')
      expect(buildingsOf(again).map((entry: { id: any }) => entry.id)).toEqual(ids)

      const other = generator.generate('PIXEL')
      const otherHex = other.seed.toString(16).padStart(8, '0')
      expect(otherHex).not.toBe(seedHex)
      expect(buildingsOf(other).map((entry: { id: any }) => entry.id)).not.toEqual(ids)
    })

    it('puts the forced theme in the instance ids', () => {
      const generator = createLegacyGenerator()
      const base = generator.generate('ROYAUME')
      const forced = generator.generate('ROYAUME', { theme: 'neon' })

      expect(base.theme.id).not.toBe('neon')
      expect(forced.theme.id).toBe('neon')
      expect(forced.structures.length).toBeGreaterThan(0)
      expect(
        forced.structures.every((entry: { id: string | string[] }) => entry.id.includes('-neon-')),
      ).toBe(true)

      const baseIds = new Set(base.structures.map((entry: { id: any }) => entry.id))
      expect(forced.structures.some((entry: { id: unknown }) => baseIds.has(entry.id))).toBe(
        false,
      )
    })

    it('keeps the same ids when a definition that is never picked is registered', () => {
      const baseIds = createLegacyGenerator()
        .generate('ROYAUME')
        .structures.map((entry: { id: any }) => entry.id)
      const registry = createLegacyStructureRegistry()
      registry.register(customDefinition('shed', { weight: 0 }))
      const generation = new WorldGenerator({ registry }).generate('ROYAUME')

      expect(generation.structures.map((entry: { id: any }) => entry.id)).toEqual(baseIds)
    })

    it('never reuses an id for a structure shifted by a registry change', () => {
      const registry = createLegacyStructureRegistry()
      registry.register(customDefinition('shed', { weight: 2 }))
      const shiftedGenerator = new WorldGenerator({ registry })
      let reused = 0
      let picked = 0
      const seeds = [
        'ROYAUME',
        'ALPHA',
        'SIEGE',
        'NEON',
        'TOXIC',
        'BOREAL',
        'RUINS',
        'FROST',
      ]
      for (const seed of seeds) {
        const base = createLegacyGenerator().generate(seed)
        const shifted = shiftedGenerator.generate(seed)

        if (shifted.structures.some((entry: { definitionId: string }) => entry.definitionId === 'shed')) {
          picked += 1
        }
        const baseById = new Map(
          base.structures.map((entry: { id: any }) => [entry.id, entry]),
        )
        const ids = new Set(shifted.structures.map((entry: { id: any }) => entry.id))
        expect(ids.size).toBe(shifted.structures.length)
        for (const structure of shifted.structures) {
          const previous = baseById.get(structure.id)
          if (previous === undefined) continue
          reused += 1
          expect(structure.definitionId).toBe(previous.definitionId)
          expect(structure.position).toEqual(previous.position)
        }
      }
      // An id may only be shared with the same structure in the unshifted
      // world, and the shift must actually leave some structures untouched.
      expect(picked).toBeGreaterThan(0)
      expect(reused).toBeGreaterThan(0)
    })

    it('builds wall, decor and roof colliders from the definition values', () => {
      const generator = createLegacyGenerator()
      const registry = createLegacyStructureRegistry()
      const generation = generator.generate('ROYAUME')
      const flat = new Set(generation.colliders)

      for (const structure of buildingsOf(generation)) {
        const definition = registry.get(structure.definitionId)
        const roofSpec = definition.structural.roof
        const walls = structure.colliders.filter(
          (collider: { kind: string }) => collider.kind === 'wall',
        )
        expect(walls.length).toBeGreaterThanOrEqual(4)

        // Outer walls, interior partitions, pillars and columns are all
        // wall-kind colliders: their thickness is one of the declared values.
        const thicknesses = [definition.wallThickness]
        for (const module of definition.modules ?? []) {
          if (module.kind === 'partition') thicknesses.push(module.thickness)
          if (module.kind === 'cross-partition') {
            thicknesses.push(definition.wallThickness * module.thicknessRatio)
          }
          if (module.kind === 'pillar' || module.kind === 'column') {
            thicknesses.push(module.size)
          }
        }

        const height = structure.dimensions.height
        // The legacy ruin column only stands above the wall height.
        const columnExtra = (definition.modules ?? [])
          .filter((module: { kind: string }) => module.kind === 'column')
          .reduce((tallest: number, module: { extraHeight: number }) => Math.max(tallest, module.extraHeight), 0)
        for (const collider of structure.colliders) {
          expect(flat.has(collider)).toBe(true)
          expect(collider.structureId).toBe(structure.id)
          expect(collider.alive).toBe(true)
          expect(collider.solid).toBe(true)
          expect(collider.destructible).toBe(false)
          expect(collider.explosive).toBe(false)
          expect(collider.hp).toBe(0)
          expect(collider.score).toBe(0)
        }
        for (const wall of walls) {
          expect(wall.map).toBe(true)
          expect(wall.miny).toBeGreaterThanOrEqual(0)
          expect(wall.maxy).toBeLessThanOrEqual(height + columnExtra + 1e-9)
          // A wall segment is a long box: one horizontal axis is its declared
          // thickness (a ruined side can be cut into segments shorter than it).
          const spans = [wall.maxx - wall.minx, wall.maxz - wall.minz]
          expect(
            thicknesses.some((value) =>
              spans.some((span) => Math.abs(span - value) < 1e-9),
            ),
          ).toBe(true)
        }

        // Every wall side keeps a full-height segment: openings never remove
        // the whole side.
        const fullHeight = walls.filter((wall: { miny: number }) => wall.miny === 0)
        expect(fullHeight.length).toBeGreaterThanOrEqual(1)

        const roofModules = structure.modules.filter(
          (module: { kind: string }) => module.kind === 'roof' || module.kind === 'roof-bands',
        )
        expect(roofModules.length).toBe(roofSpec === undefined ? 0 : 1)

        if (roofSpec === undefined) continue
        const expectedWidth =
          structure.dimensions.width + (roofSpec.expand.width ?? 0)
        const slabs = structure.colliders.filter(
          (collider: { kind: string; maxx: number; minx: number; miny: number; maxy: number }) =>
            collider.kind === 'roof' &&
            Math.abs(collider.maxx - collider.minx - expectedWidth) < 1e-9 &&
            Math.abs(collider.miny - height) < 1e-9 &&
            Math.abs(collider.maxy - height - roofSpec.thickness) < 1e-9,
        )
        expect(slabs.every((slab: { map: boolean }) => slab.map === false)).toBe(true)
        if (roofSpec.bands === undefined) {
          expect(slabs.length).toBe(1)
          expect(slabs[0].maxz - slabs[0].minz).toBeCloseTo(
            structure.dimensions.depth + roofSpec.expand.depth,
          )
        } else {
          // Warehouse skylight strips: strip, narrow middle strip, strip.
          expect(slabs.length).toBe(3)
          const depths = slabs
            .map((slab: { maxz: number; minz: number }) => Number((slab.maxz - slab.minz).toFixed(9)))
            .sort((left: number, right: number) => left - right)
          expect(depths).toEqual([
            roofSpec.bands.middle,
            roofSpec.bands.strip,
            roofSpec.bands.strip,
          ])
        }
      }
    })

    it('rolls the legacy openings of each building into its walls and modules', () => {
      const registry = createLegacyStructureRegistry()
      const generation = new WorldGenerator({ registry }).generate('ROYAUME')

      for (const structure of buildingsOf(generation)) {
        const definition = registry.get(structure.definitionId)
        const spec = definition.generation.placement.openings
        const walls = structure.colliders.filter(
          (collider: { kind: string }) => collider.kind === 'wall',
        )
        const modules = structure.modules

        if (spec.gaps !== undefined) {
          expect(structure.openings.every((o: { type: string }) => o.type === 'gap')).toBe(true)
          expect(structure.entrances).toEqual([])
        } else {
          const doors = structure.openings.filter((o: { type: string }) => o.type === 'door')
          const windows = structure.openings.filter((o: { type: string }) => o.type === 'window')
          expect(doors.length).toBeLessThanOrEqual(spec.doors)
          expect(structure.entrances.length).toBe(doors.length)
          if (spec.windows !== undefined) {
            const max =
              typeof spec.windows === 'number' ? spec.windows : spec.windows.max
            expect(windows.length).toBeLessThanOrEqual(max)
          }
          for (const opening of structure.openings) {
            expect(opening.end).toBeGreaterThan(opening.start)
            expect(['N', 'S', 'E', 'W']).toContain(opening.side)
          }
        }

        // Outer wall modules carry the rolled openings; decor wall colliders
        // (pillars, partitions, columns) are not part of this layout.
        const wallModules = modules.filter((module: { kind: string }) => module.kind === 'wall')
        expect(wallModules.length).toBeGreaterThanOrEqual(4)
        expect(walls.length).toBeGreaterThanOrEqual(wallModules.length)
        const hasRoof = definition.structural.roof !== undefined
        expect(
          modules.filter(
            (module: { kind: string }) => module.kind === 'roof' || module.kind === 'roof-bands',
          ).length,
        ).toBe(hasRoof ? 1 : 0)

        // Each entrance is a door opening, exposed as a mutable access point.
        for (const entrance of structure.entrances) {
          expect(structure.getEntrance(entrance.id).state).toBe('open')
          expect(structure.setEntranceState(entrance.id, 'closed').state).toBe(
            'closed',
          )
        }
      }
    })

    it('carries the colliders rolled by the decor modules into the world', () => {
      const registry = createLegacyStructureRegistry()
      const generator = new WorldGenerator({ registry })
      const seen = new Set()
      const decorColliderCount = (modules: any[]) =>
        modules.reduce((count: number, module: { kind: string }) => {
          if (module.kind === 'roof-parapet') return count + 4
          if (
            [
              'roof-chimney',
              'pillar',
              'partition',
              'cross-partition',
              'roof-plot',
              'rubble',
              'column',
            ].includes(module.kind)
          ) {
            return count + 1
          }
          return count
        }, 0)

      for (const seed of [
        'ROYAUME',
        'ALPHA',
        'NEON',
        'TOXIC',
        'BOREAL',
        'RUINS',
      ]) {
        const generation = generator.generate(seed)
        for (const structure of buildingsOf(generation)) {
          const definition = registry.get(structure.definitionId)
          const wallModules = structure.modules.filter(
            (module: { kind: string }) => module.kind === 'wall',
          ).length
          const roofSpec = definition.structural.roof
          const roofSlabs =
            roofSpec === undefined ? 0 : roofSpec.bands === undefined ? 1 : 3
          const decor = decorColliderCount(structure.modules)
          const decorModules = structure.modules.filter(
            (module: { kind: string }) =>
              module.kind !== 'wall' &&
              module.kind !== 'roof' &&
              module.kind !== 'roof-bands',
          )
          if (decorModules.length > 0) seen.add(structure.definitionId)

          expect(structure.colliders.length).toBe(
            wallModules + roofSlabs + decor,
          )
        }
      }

      // Every legacy building except the ruin-side-less ones rolled at least
      // one decor module across those seeds.
      expect(seen.has('house')).toBe(true)
      expect(seen.has('warehouse')).toBe(true)
      expect(seen.has('lab')).toBe(true)
      expect(seen.has('bunker')).toBe(true)
      expect(seen.has('tower')).toBe(true)
    })

    it('keeps solid four-wall buildings when the definition declares no openings', () => {
      const registry = new StructureRegistry()
      registry.register(
        customDefinition('plain', { colliders: [], structural: {} }),
      )
      const generation = new WorldGenerator({
        registry,
        buildingCount: 1,
        buildingCountSpread: 0,
      }).generate('ROYAUME')

      expect(generation.structures.length).toBe(1)
      const [structure] = generation.structures
      expect(structure.openings).toEqual([])
      expect(structure.colliders.length).toBe(4)
      expect(structure.colliders.every((c: { miny: number }) => c.miny === 0)).toBe(true)
    })

    it('places chest spots inside the building body with the legacy inset', () => {
      const generator = createLegacyGenerator()
      const registry = createLegacyStructureRegistry()
      const generation = generator.generate('ROYAUME')

      expect(generation.chestSpots.length).toBeGreaterThan(0)
      const buildings = buildingsOf(generation)
      const used = buildings.map(() => 0)

      for (const spot of generation.chestSpots) {
        expect(spot.inside).toBe(true)
        const index = buildings.findIndex((structure: { definitionId?: any; position?: any; dimensions?: any }) => {
          const { inset } = registry.get(structure.definitionId).generation
            .placement.chestSpots
          const { position, dimensions } = structure
          return (
            spot.x >= position.x - dimensions.width / 2 + inset &&
            spot.x <= position.x + dimensions.width / 2 - inset &&
            spot.z >= position.z - dimensions.depth / 2 + inset &&
            spot.z <= position.z + dimensions.depth / 2 - inset
          )
        })
        expect(index).toBeGreaterThanOrEqual(0)
        used[index] += 1
      }

      for (const [index, structure] of buildings.entries()) {
        const { chestSpots } = registry.get(structure.definitionId).generation
          .placement
        expect(used[index]).toBeGreaterThanOrEqual(chestSpots.min)
        expect(used[index]).toBeLessThanOrEqual(chestSpots.max)
      }
    })
  })

  describe('placement on the occupancy grid', () => {
    it('never overlaps footprints, keeps the halo free and leaves spawn and plaza clear', () => {
      const generator = createLegacyGenerator()

      for (const seed of SEEDS) {
        expectValidLegacyPlacement(generator.generate(seed))
      }
    })

    it('keeps every structure inside the world bounds', () => {
      const generator = createLegacyGenerator()

      for (const seed of SEEDS) {
        // Legacy road lamps stand up to ±143.75, far past the world half
        // extent: only the buildings are bounded like the legacy loop.
        for (const structure of buildingsOf(generator.generate(seed))) {
          const { position, dimensions } = structure
          const halfWidth = dimensions.width / 2
          const halfDepth = dimensions.depth / 2
          expect(Math.abs(position.x) + halfWidth).toBeLessThan(
            WORLD_HALF_EXTENT,
          )
          expect(Math.abs(position.z) + halfDepth).toBeLessThan(
            WORLD_HALF_EXTENT,
          )
        }
      }
    })
  })

  describe('legacy world border colliders', () => {
    // One seed per theme of `data/themes.js`, plus the default seed.
    const BORDER_SEEDS = ['ROYAUME', 'PIXEL', 'BOREAL', 'DESERT', 'TOXIC-3']

    // Same arithmetic as the legacy `genWorld` worldBox calls (L851-856).
    function expectedBorderBounds() {
      const { offset, thickness, height, length } = WORLD_BORDER
      const boxes = [
        {
          x: -WORLD_HALF_EXTENT - offset,
          z: 0,
          width: thickness,
          depth: length,
        },
        {
          x: WORLD_HALF_EXTENT + offset,
          z: 0,
          width: thickness,
          depth: length,
        },
        {
          x: 0,
          z: -WORLD_HALF_EXTENT - offset,
          width: length,
          depth: thickness,
        },
        {
          x: 0,
          z: WORLD_HALF_EXTENT + offset,
          width: length,
          depth: thickness,
        },
      ]
      return boxes.map((box) => ({
        minx: box.x - box.width / 2,
        maxx: box.x + box.width / 2,
        miny: 0,
        maxy: height,
        minz: box.z - box.depth / 2,
        maxz: box.z + box.depth / 2,
      }))
    }

    function fnv1a(text: string) {
      let hash = 2166136261 >>> 0
      for (let index = 0; index < text.length; index++) {
        hash ^= text.charCodeAt(index)
        hash = Math.imul(hash, 16777619)
      }
      return hash >>> 0
    }

    function generationFingerprint(generation: object) {
      let occupancyHash = 2166136261 >>> 0
      for (const cell of generation.occupancy) {
        occupancyHash ^= cell
        occupancyHash = Math.imul(occupancyHash, 16777619) >>> 0
      }
      return {
        themeId: generation.theme.id,
        structures: fnv1a(
          generation.structures
            .map(
              (structure: { id: any; definitionId: any; position: { x: any; y: any; z: any }; dimensions: { width: any; height: any; depth: any } }) =>
                `${structure.id}|${structure.definitionId}|${structure.position.x},${structure.position.y},${structure.position.z}|${structure.dimensions.width},${structure.dimensions.height},${structure.dimensions.depth}`,
            )
            .join(';'),
        ),
        chestSpots: fnv1a(
          generation.chestSpots.map((spot: { x: any; z: any }) => `${spot.x},${spot.z}`).join(';'),
        ),
        occupancy: occupancyHash,
        structureColliders: generation.structures.reduce(
          (total: any, structure: { colliders: string | any[] }) => total + structure.colliders.length,
          0,
        ),
      }
    }

    it('covers every theme with the fixed seed set', () => {
      const generator = createLegacyGenerator()
      const themes = BORDER_SEEDS.map(
        (seed) => generator.generate(seed).theme.id,
      )
      expect(new Set(themes)).toEqual(new Set(THEMES.map((theme) => theme.id)))
    })

    it('emits the four legacy border colliders first, with the legacy bounds', () => {
      const generator = createLegacyGenerator()
      const expected = expectedBorderBounds()

      for (const seed of BORDER_SEEDS) {
        const generation = generator.generate(seed)
        const borders = generation.colliders.slice(0, 4)

        expect(generation.colliders.length).toBeGreaterThan(4)
        expect(
          generation.colliders.filter((collider: { kind: string }) => collider.kind === 'border'),
        ).toEqual(borders)

        for (const [index, collider] of borders.entries()) {
          expect(collider.kind).toBe('border')
          expect(collider.structureId).toBeNull()
          expect(collider.map).toBe(true)
          expect(collider.solid).toBe(true)
          expect(collider.alive).toBe(true)
          expect(collider.hp).toBe(0)
          expect(collider.maxhp).toBe(0)
          expect(collider.destructible).toBe(false)
          expect(collider.explosive).toBe(false)
          expect(collider.score).toBe(0)
          expect(Object.hasOwn(collider, 'mesh')).toBe(false)
          // Exact legacy arithmetic, not rounded literals.
          expect(collider.minx).toBe(expected[index].minx)
          expect(collider.maxx).toBe(expected[index].maxx)
          expect(collider.miny).toBe(expected[index].miny)
          expect(collider.maxy).toBe(expected[index].maxy)
          expect(collider.minz).toBe(expected[index].minz)
          expect(collider.maxz).toBe(expected[index].maxz)
        }
      }
    })

    it('keeps the border colliders out of every structure and adds no buttress collider', () => {
      const generator = createLegacyGenerator()

      for (const seed of BORDER_SEEDS) {
        const generation = generator.generate(seed)
        const borders = generation.colliders.slice(0, 4)
        const borderSet = new Set(borders)
        const owned = new Set()

        for (const structure of generation.structures) {
          for (const collider of structure.colliders) {
            expect(borderSet.has(collider)).toBe(false)
            expect(collider.structureId).toBe(structure.id)
            owned.add(collider)
          }
        }

        // Every collider after the four borders belongs to a structure: the
        // decorative buttresses of the legacy stay out of the logical world.
        expect(generation.colliders).toHaveLength(borders.length + owned.size)
        expect(
          generation.colliders
            .slice(borders.length)
            .every((collider: unknown) => owned.has(collider)),
        ).toBe(true)
        expect(
          generation.colliders.every(
            (collider: { solid: boolean; alive: boolean }) => collider.solid === true && collider.alive === true,
          ),
        ).toBe(true)
      }
    })

    it('consumes no random draw: structures, chest spots and occupancy are unchanged', () => {
      const generator = createLegacyGenerator()
      // Fingerprints recorded on the generator version 4 output: legacy
      // parity draw order and legacy accessory props included. The border
      // colliders are pure data appended ahead of the building colliders and
      // must not move a single draw.
      const expected = {
        ROYAUME: {
          themeId: 'ruins',
          structures: 690101673,
          chestSpots: 1216328658,
          occupancy: 3720651798,
          structureColliders: 301,
        },
        PIXEL: {
          themeId: 'desert',
          structures: 3354721336,
          chestSpots: 3738121229,
          occupancy: 121741956,
          structureColliders: 282,
        },
        BOREAL: {
          themeId: 'neon',
          structures: 1048795934,
          chestSpots: 2847371986,
          occupancy: 3608953871,
          structureColliders: 268,
        },
        DESERT: {
          themeId: 'boreal',
          structures: 2908883953,
          chestSpots: 2631510052,
          occupancy: 2783039031,
          structureColliders: 283,
        },
        'TOXIC-3': {
          themeId: 'toxic',
          structures: 2485797049,
          chestSpots: 2026845557,
          occupancy: 1779099749,
          structureColliders: 293,
        },
      }

      for (const seed of BORDER_SEEDS) {
        const generation = generator.generate(seed)
        expect(generationFingerprint(generation)).toEqual(expected[seed])
        expect(generation.colliders).toHaveLength(
          expected[seed].structureColliders + 4,
        )
      }
    })
  })

  describe('definition-driven generation', () => {
    it('generates from whatever the registry holds, with no hardcoded type', () => {
      const registry = createRegistry(
        customDefinition('observatory', {
          placement: {
            tiles: { width: { min: 3, max: 3 }, depth: { min: 3, max: 3 } },
            height: { min: 7, max: 7 },
          },
        }),
        customDefinition('generator', {
          placement: {
            tiles: { width: { min: 2, max: 2 }, depth: { min: 2, max: 2 } },
            height: { min: 1.4, max: 1.4 },
          },
        }),
      )
      const generator = new WorldGenerator({
        registry,
        buildingCount: 4,
        buildingCountSpread: 0,
      })

      const generation = generator.generate('ROYAUME')
      expect(generation.structures.length).toBe(4)
      expect(
        generation.structures.every((entry: { definitionId: string }) =>
          ['observatory', 'generator'].includes(entry.definitionId),
        ),
      ).toBe(true)
      expectValidLegacyPlacement({
        ...generation,
        keyLocations: WORLD_KEY_LOCATIONS,
      })
    })

    it('generates an empty but valid world when the registry has no eligible building', () => {
      const generator = new WorldGenerator({ registry: createRegistry() })
      const generation = generator.generate('ROYAUME')

      expect(generation.structures).toEqual([])
      // An empty world still keeps its four world-owned border colliders.
      expect(generation.colliders).toHaveLength(4)
      expect(
        generation.colliders.every((collider: { kind: string }) => collider.kind === 'border'),
      ).toBe(true)
      expect(generation.chestSpots).toEqual([])
      expect(generation.spawn).toEqual({ x: 0, z: 0 })
      expect(generation.occupancy).toHaveLength(MAP_SIZE * MAP_SIZE)

      const world = new World({ generator })
      world.regenerate('ROYAUME')
      expect(world.isGenerated).toBe(true)
      expect(world.structures).toEqual([])
      expect(world.colliderCount).toBe(4)
    })

    it('never picks a definition with a zero weight', () => {
      const registry = createRegistry(
        customDefinition('ghost', { weight: 0 }),
        customDefinition('visible', { weight: 1 }),
      )
      const generator = new WorldGenerator({
        registry,
        buildingCount: 3,
        buildingCountSpread: 0,
      })

      for (const seed of SEEDS) {
        const generation = generator.generate(seed)
        expect(generation.structures.length).toBe(3)
        expect(
          generation.structures.every(
            (entry: { definitionId: string }) => entry.definitionId === 'visible',
          ),
        ).toBe(true)
      }
    })

    it('honours the definition weights', () => {
      const registry = createRegistry(
        customDefinition('heavy', { weight: 9 }),
        customDefinition('light', { weight: 1 }),
      )
      const generator = new WorldGenerator({
        registry,
        buildingCount: 3,
        buildingCountSpread: 0,
      })

      let heavy = 0
      let light = 0
      for (let index = 0; index < 40; index++) {
        for (const structure of generator.generate(`WEIGHT-${index}`)
          .structures) {
          if (structure.definitionId === 'heavy') heavy += 1
          else light += 1
        }
      }

      expect(heavy + light).toBe(120)
      expect(heavy).toBeGreaterThan(90)
      expect(light).toBeGreaterThan(0)
    })

    it('honours the themes filter of a definition', () => {
      const registry = createRegistry(
        customDefinition('neon-only', {
          weight: 100,
          themes: ['neon'],
        }),
      )
      const generator = new WorldGenerator({
        registry,
        buildingCount: 2,
        buildingCountSpread: 0,
      })

      const neon = generator.generate('ROYAUME', { theme: 'neon' })
      expect(neon.structures.length).toBe(2)
      expect(
        neon.structures.every((entry: { definitionId: string }) => entry.definitionId === 'neon-only'),
      ).toBe(true)

      const ruins = generator.generate('ROYAUME', { theme: 'ruins' })
      expect(ruins.structures).toEqual([])
    })

    it('honours the placement constraints of a definition', () => {
      const registry = createRegistry(
        customDefinition('outpost', {
          placement: {
            tiles: { width: { min: 4, max: 4 }, depth: { min: 3, max: 3 } },
            height: { min: 4, max: 4 },
            inset: 1,
            clearance: 2,
            margin: 5,
            minRadius: 45,
            chestSpots: { min: 2, max: 2, inset: 1 },
          },
          roof: { expand: { width: 0.4, depth: 0.2 }, thickness: 0.25 },
        }),
      )
      const generator = new WorldGenerator({
        registry,
        buildingCount: 6,
        buildingCountSpread: 0,
      })
      const generation = generator.generate('CONSTRAINTS')
      const { occupancy } = generation

      expect(generation.structures.length).toBeGreaterThan(0)
      expect(generation.chestSpots.length).toBe(
        generation.structures.length * 2,
      )
      for (const structure of generation.structures) {
        const rect = tileRect(structure)
        expect(rect.width).toBe(4)
        expect(rect.depth).toBe(3)
        expect(structure.dimensions.height).toBe(4)
        expect(structure.dimensions.width).toBe(4 * TILE_SIZE - 1)
        expect(structure.dimensions.depth).toBe(3 * TILE_SIZE - 1)
        expect(structure.position.y).toBe(0)
        expect(
          Math.hypot(structure.position.x, structure.position.z),
        ).toBeGreaterThanOrEqual(45)

        // margin: 5 keeps the footprint five tiles away from the border.
        expect(rect.i0).toBeGreaterThanOrEqual(5)
        expect(rect.j0).toBeGreaterThanOrEqual(5)
        expect(rect.i0 + rect.width).toBeLessThanOrEqual(MAP_SIZE - 5)
        expect(rect.j0 + rect.depth).toBeLessThanOrEqual(MAP_SIZE - 5)

        // clearance: 2 keeps a two-tile halo free around the footprint.
        for (let j = rect.j0 - 2; j < rect.j0 + rect.depth + 2; j++) {
          for (let i = rect.i0 - 2; i < rect.i0 + rect.width + 2; i++) {
            const inside =
              i >= rect.i0 &&
              i < rect.i0 + rect.width &&
              j >= rect.j0 &&
              j < rect.j0 + rect.depth
            if (inside) continue
            expect(occupancy[cellIndex(i, j)]).toBe(OCCUPANCY.FREE)
          }
        }

        const [roof] = structure.colliders.filter(
          (collider: { kind: string }) => collider.kind === 'roof',
        )
        expect(roof.maxx - roof.minx).toBeCloseTo(
          structure.dimensions.width + 0.4,
        )
        expect(roof.maxz - roof.minz).toBeCloseTo(
          structure.dimensions.depth + 0.2,
        )
      }
    })

    it('fails loudly on malformed placement or roof data', () => {
      const generateWith = (definition: { id: any; category: "building"; dimensions: { width: number; height: number; depth: number }; footprint: { width: number; depth: number }; wallThickness: number; generation: { weight: number; themes: null; placement: { tiles: { width: { min: number; max: number }; depth: { min: number; max: number } }; height: { min: number; max: number }; inset: number; clearance: number; margin: number } } }) =>
        new WorldGenerator({
          registry: createRegistry(definition),
          buildingCount: 1,
          buildingCountSpread: 0,
        }).generate('ROYAUME')

      expect(() =>
        generateWith(customDefinition('bad-a', { placement: { gravity: 1 } })),
      ).toThrow(/unknown field "gravity"/)
      expect(() =>
        generateWith(
          customDefinition('bad-b', {
            placement: {
              tiles: {
                width: { min: 5, max: 3 },
                depth: { min: 3, max: 3 },
              },
            },
          }),
        ),
      ).toThrow(/max must be greater than or equal to min/)
      expect(() =>
        generateWith(
          customDefinition('bad-c', {
            placement: {
              tiles: { width: { min: 2, max: 2 }, depth: { min: 2, max: 2 } },
              inset: 5,
            },
          }),
        ),
      ).toThrow(/inset leaves no room/)
      expect(() =>
        generateWith(
          customDefinition('bad-d', {
            placement: { chestSpots: { min: 1, max: 1, inset: 6 } },
          }),
        ),
      ).toThrow(/chestSpots inset leaves no room/)
      expect(() =>
        generateWith(
          customDefinition('bad-e', {
            placement: {
              tiles: { width: { min: 1, max: 70 }, depth: { min: 1, max: 3 } },
            },
          }),
        ),
      ).toThrow(/must fit inside/)
      expect(() =>
        generateWith(customDefinition('bad-f', { roof: { thickness: 0 } })),
      ).toThrow(/greater than 0/)
      expect(() =>
        generateWith(
          customDefinition('bad-g', { roof: { thickness: 1, slope: 2 } }),
        ),
      ).toThrow(/unknown field "slope"/)
    })

    it('requires the window head to sit above the sill', () => {
      const generateWith = (openings: { windows: number; sill?: number; head?: number }) =>
        new WorldGenerator({
          registry: createRegistry(
            customDefinition('glazed', {
              placement: { openings },
            }),
          ),
          buildingCount: 1,
          buildingCountSpread: 0,
        }).generate('ROYAUME')

      expect(() => generateWith({ windows: 1, sill: 1.4, head: 1.4 })).toThrow(
        /head must be greater than sill/,
      )
      expect(() => generateWith({ windows: 1, sill: 2, head: 1 })).toThrow(
        RangeError,
      )
      expect(() =>
        generateWith({ windows: 1, sill: 1.1, head: 2.1 }),
      ).not.toThrow()
      expect(() => generateWith({ windows: 1 })).not.toThrow()
      // A missing bound is compared against the default the roll uses
      // (sill 1.0, head 2.2).
      expect(() => generateWith({ windows: 1, sill: 2.5 })).toThrow(
        /sill 2.5, head 2.2/,
      )
      expect(() => generateWith({ windows: 1, head: 0.8 })).toThrow(
        /sill 1, head 0.8/,
      )
      expect(() => generateWith({ windows: 1, sill: 1.05 })).not.toThrow()
      expect(() => generateWith({ windows: 1, head: 1.1 })).not.toThrow()
    })

    it('exposes the registry it reads definitions from', () => {
      const registry = createLegacyStructureRegistry()
      const generator = new WorldGenerator({ registry })

      expect(generator.registry).toBe(registry)
    })

    it('exposes the building target settings read-only', () => {
      const registry = createRegistry()
      const generator = new WorldGenerator({ registry })
      const custom = new WorldGenerator({
        registry,
        buildingCount: 4,
        buildingCountSpread: 1,
      })

      expect(generator.buildingCount).toBe(9)
      expect(generator.buildingCountSpread).toBe(3)
      expect(custom.buildingCount).toBe(4)
      expect(custom.buildingCountSpread).toBe(1)
      expect(() => {
        generator.buildingCount = 99
      }).toThrow(TypeError)
      expect(() => {
        custom.buildingCountSpread = 99
      }).toThrow(TypeError)
      expect(custom.buildingCount).toBe(4)
      expect(custom.buildingCountSpread).toBe(1)
    })

    it('never mutates the registry or its definitions', () => {
      const registry = createLegacyStructureRegistry()
      const definitions = registry.definitions
      const generator = new WorldGenerator({ registry })

      generator.generate('ROYAUME')
      generator.generate('PIXEL', { theme: 'toxic' })

      expect(registry.definitions).toEqual(definitions)
      registry.definitions.forEach((definition, index) => {
        expect(definition).toBe(definitions[index])
        expect(Object.isFrozen(definition)).toBe(true)
      })
    })
  })

  describe('enemy spawn candidates', () => {
    it('emits deterministic candidates that clear every solid collider', () => {
      const generator = createLegacyGenerator()
      const generation = generator.generate('ROYAUME')
      const other = generator.generate('ROYAUME')
      const different = generator.generate('PIXEL')

      expect(generation.enemySpawnCandidates).toHaveLength(24)
      expect(other.enemySpawnCandidates).toEqual(
        generation.enemySpawnCandidates,
      )
      expect(different.enemySpawnCandidates).not.toEqual(
        generation.enemySpawnCandidates,
      )
      for (const spot of generation.enemySpawnCandidates) {
        expect(Math.abs(spot.x)).toBeLessThanOrEqual(WORLD_HALF_EXTENT - 3)
        expect(Math.abs(spot.z)).toBeLessThanOrEqual(WORLD_HALF_EXTENT - 3)
        expect(isFreeSpot(generation.colliders, spot.x, spot.z)).toBe(true)
        expect(isFreeSpot(generation.colliders, spot.x, spot.z, 0.7)).toBe(true)
      }
    })

    it('does not disturb the building draw sequence', () => {
      const generator = createLegacyGenerator()
      const generation = generator.generate('ROYAUME')
      const baseline = generator.generate('ROYAUME')

      expect(baseline.structures.map((structure: { id: any }) => structure.id)).toEqual(
        generation.structures.map((structure: { id: any }) => structure.id),
      )
      expect(baseline.chestSpots).toEqual(generation.chestSpots)
      expect(baseline.enemySpawnCandidates).toEqual(
        generation.enemySpawnCandidates,
      )
    })
  })

  describe('draw pool', () => {
    it('lists the theme-eligible definitions with a positive weight in draw order', () => {
      const registry = createRegistry(
        customDefinition('alpha', { weight: 2 }),
        customDefinition('ghost', { weight: 0 }),
        customDefinition('oasis', { themes: ['desert'] }),
        customDefinition('beta', { themes: ['ruins', 'desert'] }),
        customDefinition('gamma', { themes: ['neon'] }),
      )

      const pool = drawPoolFor(registry, 'ruins')

      expect(pool.map((definition) => definition.id)).toEqual(['alpha', 'beta'])
      expect(Object.isFrozen(pool)).toBe(true)
    })

    it('matches the legacy building pool of a theme', () => {
      const registry = createLegacyStructureRegistry()

      expect(drawPoolFor(registry, 'ruins').map((entry) => entry.id)).toEqual([
        'house',
        'warehouse',
        'lab',
        'bunker',
        'ruin',
        'tower',
        'container',
        'rock',
        'tree',
        'palisade',
        'barrel',
        'crate',
        'lamp',
      ])
    })

    it('rejects an unknown theme', () => {
      const registry = createLegacyStructureRegistry()

      expect(() => drawPoolFor(registry, 'nowhere')).toThrow(RangeError)
      expect(() => drawPoolFor(registry, '')).toThrow(TypeError)
    })
  })

  describe('construction', () => {
    it('requires a registry exposing list() and create()', () => {
      expect(() => new WorldGenerator()).toThrow(TypeError)
      expect(() => new WorldGenerator({ registry: {} })).toThrow(TypeError)
      expect(() => new WorldGenerator({ registry: null })).toThrow(TypeError)
    })

    it('validates the building count options', () => {
      const registry = createRegistry()
      expect(() => new WorldGenerator({ registry, buildingCount: -1 })).toThrow(
        RangeError,
      )
      expect(
        () => new WorldGenerator({ registry, buildingCountSpread: 1.5 }),
      ).toThrow(TypeError)
    })
  })
})

describe('World with WorldGenerator', () => {
  function createWorld() {
    const registry = createLegacyStructureRegistry()
    const generator = new WorldGenerator({ registry })
    return { registry, generator, world: new World({ generator }) }
  }

  it('adopts a generated world through regenerate()', () => {
    const { world, registry } = createWorld()

    world.regenerate('ROYAUME')

    expect(world.isGenerated).toBe(true)
    expect(world.seedStr).toBe('ROYAUME')
    expect(world.seed).toBe(hashSeed('ROYAUME'))
    expect(world.theme).toBe(themeForSeed(world.seed))
    expect(world.buildings.length).toBeGreaterThanOrEqual(9)
    expect(world.buildings.length).toBeLessThanOrEqual(12)
    expect(world.props.length).toBeGreaterThan(0)
    expect(world.structures).toEqual([...world.buildings, ...world.props])
    expect(
      world.buildings.every((structure) => structure instanceof Building),
    ).toBe(true)
    expect(world.props.every((structure) => structure instanceof Prop)).toBe(
      true,
    )
    const borderColliders = world.colliders.filter(
      (collider: { kind: string }) => collider.kind === 'border',
    )
    expect(borderColliders).toHaveLength(4)
    expect(world.colliderCount).toBe(
      borderColliders.length +
        world.structures.reduce(
          (total, structure) => total + structure.colliders.length,
          0,
        ),
    )
    expect(world.colliders).toHaveLength(world.colliderCount)
    expect(world.spawn).toEqual({ x: 0, z: 0 })
    expect(world.getKeyLocation('plaza')).toEqual({
      id: 'plaza',
      x: 0,
      z: 0,
    })
    expect(world.chestSpots.length).toBeGreaterThan(0)
    expect(world.occupancy).toHaveLength(MAP_SIZE * MAP_SIZE)
    for (const structure of world.structures) {
      expect(structure.definitionId).toBe(
        registry.get(structure.definitionId).id,
      )
    }
  })

  it('forwards the generator options through regenerate()', () => {
    const { world } = createWorld()

    world.regenerate('ROYAUME', { theme: 'boreal' })

    expect(world.theme.id).toBe('boreal')
  })

  it('regenerating the same seed yields the same ids with fresh instances', () => {
    const { world } = createWorld()

    world.regenerate('ROYAUME')
    const first = world.structures
    const firstIds = first.map((structure) => structure.id)
    const firstColliders = world.colliders
    const firstOccupancy = world.occupancy

    world.regenerate('ROYAUME')
    const second = world.structures

    expect(second.map((structure) => structure.id)).toEqual(firstIds)
    expect(second).not.toBe(first)
    expect(first.every((structure) => structure.isDisposed)).toBe(true)
    expect(first.every((structure) => structure.colliderCount === 0)).toBe(true)
    expect(second.every((structure) => !structure.isDisposed)).toBe(true)
    for (const structure of first) {
      expect(world.getStructure(structure.id)).not.toBe(structure)
    }
    for (const collider of firstColliders) {
      expect(world.colliders.includes(collider)).toBe(false)
    }
    expect(world.occupancy).toEqual(firstOccupancy)
    expect(world.occupancy).not.toBe(firstOccupancy)
  })

  it('drops the colliders of a generated structure removed from the world', () => {
    const { world } = createWorld()
    world.regenerate('ROYAUME')

    const [structure] = world.structures
    const before = world.colliderCount
    const owned = structure.colliders.length

    expect(world.removeStructure(structure)).toBe(true)
    expect(world.colliderCount).toBe(before - owned)
    expect(world.getStructure(structure.id)).toBeNull()

    // Destroying keeps the ruin and drops its colliders (destroy != dispose).
    const victim = world.structures[0]
    const count = world.colliderCount
    victim.destroy()
    expect(world.colliderCount).toBe(count - victim.colliders.length)
    expect(world.getStructure(victim.id)).toBe(victim)
    expect(victim.isDestroyed).toBe(true)
    expect(victim.isDisposed).toBe(false)
  })

  it('replaces the border colliders on regenerate, clears them on dispose and spares them on removeStructure', () => {
    const { world } = createWorld()
    world.regenerate('ROYAUME')
    const firstBorders = world.colliders.filter(
      (collider: { kind: string }) => collider.kind === 'border',
    )
    expect(firstBorders).toHaveLength(4)

    world.regenerate('PIXEL')
    const secondBorders = world.colliders.filter(
      (collider: { kind: string }) => collider.kind === 'border',
    )
    expect(secondBorders).toHaveLength(4)
    for (const collider of firstBorders) {
      expect(world.colliders.includes(collider)).toBe(false)
      expect(secondBorders.includes(collider)).toBe(false)
    }

    const [structure] = world.structures
    expect(world.removeStructure(structure)).toBe(true)
    expect(world.colliders).toEqual(expect.arrayContaining(secondBorders))
    expect(
      world.colliders.filter((collider: { kind: string }) => collider.kind === 'border'),
    ).toEqual(secondBorders)

    world.dispose()
    expect(world.colliderCount).toBe(0)
    expect(world.colliders).toEqual([])
  })

  it('populates enemy spawn candidates, replaces them on regenerate and clears them on dispose', () => {
    const { world } = createWorld()

    world.regenerate('ROYAUME')
    const first = world.enemySpawnCandidates
    expect(first.length).toBeGreaterThan(0)
    expect(world.spawnManager.enemySpawnCandidates).toEqual(first)
    expect(Object.isFrozen(first)).toBe(true)
    expect(Object.isFrozen(first[0])).toBe(true)
    for (const spot of first) {
      expect(world.spawnManager.isFreeSpot(spot.x, spot.z)).toBe(true)
    }

    world.regenerate('PIXEL')
    expect(world.enemySpawnCandidates).not.toEqual(first)

    world.dispose()
    expect(world.enemySpawnCandidates).toEqual([])
    expect(world.spawnManager.enemySpawnCandidates).toEqual([])
    expect(world.spawnManager.isFreeSpot(0, 0)).toBe(true)
  })

  it('refuses two structures sharing an id, even from two registries', () => {
    const first = createLegacyStructureRegistry()
    const second = createLegacyStructureRegistry()
    const left = first.create('house')
    const right = second.create('house')

    // Both registries hand out the same auto id: the world must refuse it.
    expect(left.id).toBe('house-1')
    expect(right.id).toBe('house-1')

    const generator = {
      generate: () => ({
        seedStr: 'ROYAUME',
        seed: 123,
        theme: THEMES[0],
        structures: [left, right],
        colliders: [...left.colliders, ...right.colliders],
        spawn: { x: 0, z: 0 },
      }),
    }
    const world = new World({ generator })

    expect(() => world.regenerate('ROYAUME')).toThrow(
      /Duplicate structure instance id: "house-1"/,
    )
    expect(world.isGenerated).toBe(false)
    expect(world.structures).toEqual([])
  })
})
