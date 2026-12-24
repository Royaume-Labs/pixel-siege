import { describe, expect, it } from 'vitest'

import { STRUCTURE_CATEGORIES, TILE_SIZE } from '../world-constants.ts'
import { Building } from './building.ts'
import {
  LEGACY_BUILDING_DEFINITIONS,
  createLegacyStructureRegistry,
} from './legacy-buildings.ts'
import { StructureRegistry } from './structure-registry.ts'

const LEGACY_IDS = ['house', 'warehouse', 'lab', 'bunker', 'ruin', 'tower']

const EXPECTED = {
  house: {
    weight: 3,
    wallThickness: 0.55,
    tiles: { width: [5, 7], depth: [5, 7] },
    height: [3.3, 4.3],
    roof: { expand: 0.6, thickness: 0.35, beforeDecor: true },
    chests: [1, 2, 2.2],
    centerGap: 0,
    nominalTiles: [6, 6],
  },
  warehouse: {
    weight: 2,
    wallThickness: 0.55,
    tiles: { width: [8, 10], depth: [7, 9] },
    height: [5, 5],
    roof: {
      expand: 0.6,
      thickness: 0.3,
      bands: { strip: 1.9, middle: 1.2, overhang: 0.25 },
      beforeDecor: false,
    },
    chests: [2, 3, 2.4],
    centerGap: 0,
    nominalTiles: [9, 8],
  },
  lab: {
    weight: 1,
    wallThickness: 0.5,
    tiles: { width: [7, 9], depth: [6, 8] },
    height: [3.5, 4],
    roof: { expand: 0.6, thickness: 0.32, beforeDecor: false },
    // Legacy `buildLab` rolls the two chest spots on one side of the centre.
    chests: [2, 2, 2.2],
    centerGap: 2.4,
    nominalTiles: [8, 7],
  },
  bunker: {
    weight: 1,
    wallThickness: 1,
    tiles: { width: [5, 7], depth: [5, 6] },
    height: [2.7, 2.7],
    roof: { expand: 0.8, thickness: 0.6, beforeDecor: true },
    chests: [1, 1, 2.4],
    centerGap: 0,
    nominalTiles: [6, 5],
  },
  ruin: {
    weight: 2,
    wallThickness: 0.55,
    tiles: { width: [6, 8], depth: [5, 7] },
    height: [2.6, 3.6],
    roof: null,
    chests: [1, 1, 2.2],
    centerGap: 0,
    nominalTiles: [7, 6],
  },
  tower: {
    weight: 1,
    wallThickness: 0.65,
    tiles: { width: [3, 3], depth: [3, 3] },
    height: [6.5, 8.2],
    roof: { expand: 0.9, thickness: 0.4, beforeDecor: true },
    chests: [1, 1, 2],
    centerGap: 0,
    nominalTiles: [3, 3],
  },
}

describe('legacy building definitions', () => {
  it('declares the six legacy building kinds in legacy pool order', () => {
    expect(LEGACY_BUILDING_DEFINITIONS.map((entry) => entry.id)).toEqual(
      LEGACY_IDS,
    )
  })

  it('reproduces the legacy kinds pool weights', () => {
    const weights = LEGACY_BUILDING_DEFINITIONS.map(
      (entry) => entry.generation.weight,
    )
    expect(weights).toEqual([3, 2, 1, 1, 2, 1])
    // The legacy pool holds 10 entries (three houses, two warehouses, ...).
    expect(weights.reduce((total, weight) => total + weight, 0)).toBe(10)
  })

  it('registers the six building definitions then the seven prop definitions', () => {
    const registry = createLegacyStructureRegistry()

    expect(registry).toBeInstanceOf(StructureRegistry)
    expect(registry.size).toBe(13)
    const buildings = registry.list({ category: STRUCTURE_CATEGORIES.BUILDING })
    const props = registry.list({ category: STRUCTURE_CATEGORIES.PROP })
    expect(buildings.map((definition) => definition.id)).toEqual([
      ...LEGACY_IDS,
    ])
    expect(props.map((definition) => definition.id)).toEqual([
      'container',
      'rock',
      'tree',
      'palisade',
      'barrel',
      'crate',
      'lamp',
    ])
    expect(registry.definitions).toEqual([...buildings, ...props])
    for (const id of LEGACY_IDS) {
      expect(registry.has(id)).toBe(true)
      expect(registry.get(id)!.category).toBe(STRUCTURE_CATEGORIES.BUILDING)
    }
  })

  it('keeps the legacy dimensions, footprint and config values per type', () => {
    const registry = createLegacyStructureRegistry()

    for (const id of LEGACY_IDS) {
      const definition = registry.get(id)
      const expected = EXPECTED[id as keyof typeof EXPECTED]
      const { placement } = definition!.generation

      expect(definition!.wallThickness).toBe(expected.wallThickness)
      expect(definition!.generation.weight).toBe(expected.weight)
      expect(definition!.generation.themes).toBeNull()

      expect(placement.tiles!.width).toEqual({
        min: expected.tiles.width[0],
        max: expected.tiles.width[1],
      })
      expect(placement.tiles!.depth).toEqual({
        min: expected.tiles.depth[0],
        max: expected.tiles.depth[1],
      })
      expect(placement.height).toEqual({
        min: expected.height[0],
        max: expected.height[1],
      })
      expect(placement.inset).toBe(1.2)
      expect(placement.clearance).toBe(1)
      expect(placement.margin).toBe(2)
      expect(placement.chestSpots).toEqual({
        min: expected.chests[0],
        max: expected.chests[1],
        inset: expected.chests[2],
        ...(expected.centerGap === 0 ? {} : { centerGap: expected.centerGap }),
      })

      const [nominalWidthTiles, nominalDepthTiles] = expected.nominalTiles
      expect(definition!.footprint).toEqual({
        width: nominalWidthTiles * TILE_SIZE,
        depth: nominalDepthTiles * TILE_SIZE,
      })
      // Legacy body size is the tile footprint minus 1.2 on each horizontal axis.
      expect(definition!.dimensions.width).toBeCloseTo(
        nominalWidthTiles * TILE_SIZE - 1.2,
      )
      expect(definition!.dimensions.depth).toBeCloseTo(
        nominalDepthTiles * TILE_SIZE - 1.2,
      )

      if (expected.roof === null) {
        expect(definition!.structural!.roof).toBeUndefined()
      } else if (!('bands' in expected.roof)) {
        expect(definition!.structural!.roof).toEqual({
          expand: { width: expected.roof.expand, depth: expected.roof.expand },
          thickness: expected.roof.thickness,
          beforeDecor: expected.roof.beforeDecor,
        })
      } else {
        // Warehouse skylight bands: the expand only grows the width, the band
        // depths come from the legacy strip / middle / overhang values.
        expect(definition!.structural!.roof).toEqual({
          expand: { width: expected.roof.expand },
          thickness: expected.roof.thickness,
          bands: expected.roof.bands,
          beforeDecor: expected.roof.beforeDecor,
        })
      }
    }
  })

  it('keeps the nominal dimensions inside the legacy roll ranges', () => {
    const registry = createLegacyStructureRegistry()

    for (const id of LEGACY_IDS) {
      const definition = registry.get(id)
      const { placement } = definition!.generation
      expect(definition!.dimensions.height).toBeGreaterThanOrEqual(
        placement.height!.min,
      )
      expect(definition!.dimensions.height).toBeLessThanOrEqual(
        placement.height!.max,
      )
      expect(definition!.footprint.width).toBeGreaterThanOrEqual(
        placement.tiles!.width!.min * TILE_SIZE,
      )
      expect(definition!.footprint.width).toBeLessThanOrEqual(
        placement.tiles!.width!.max * TILE_SIZE,
      )
    }
  })

  it('instantiates legacy types as plain Building instances, with no class per type', () => {
    const registry = createLegacyStructureRegistry()

    for (const id of LEGACY_IDS) {
      const instance = registry.create(id, { id: `${id}-test` })
      expect(instance).toBeInstanceOf(Building)
      expect(Object.getPrototypeOf(instance)).toBe(Building.prototype)
      expect(instance.definitionId).toBe(id)
      expect(instance.category).toBe(STRUCTURE_CATEGORIES.BUILDING)
    }
  })

  it('returns an independent registry on every call', () => {
    const first = createLegacyStructureRegistry()
    const second = createLegacyStructureRegistry()

    expect(first).not.toBe(second)
    expect(first.get('house')).not.toBe(second.get('house'))
    expect(first.get('house')).toEqual(second.get('house'))

    first.register({
      id: 'observatory',
      category: STRUCTURE_CATEGORIES.BUILDING,
      dimensions: { width: 6, height: 8, depth: 6 },
    })

    expect(first.has('observatory')).toBe(true)
    expect(second.has('observatory')).toBe(false)
    expect(second.size).toBe(13)
  })

  it('never mutates the raw definitions when registering them', () => {
    const before = JSON.parse(JSON.stringify(LEGACY_BUILDING_DEFINITIONS))
    createLegacyStructureRegistry()

    expect(JSON.parse(JSON.stringify(LEGACY_BUILDING_DEFINITIONS))).toEqual(
      before,
    )
    expect(Object.isFrozen(LEGACY_BUILDING_DEFINITIONS)).toBe(true)
  })
})
