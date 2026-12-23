import { describe, expect, it } from 'vitest'

import { STRUCTURE_CATEGORIES } from '../world-constants.ts'
import {
  computeDefinitionVersion,
  createStructureDefinition,
  verifyDefinitionVersion,
  type StructureDefinitionInput,
} from './structure-definition.ts'

// Overrides are untyped: many tests pass invalid fields on purpose.
function createBuildingDefinition(overrides: object = {}) {
  return {
    id: 'house',
    name: 'House',
    category: STRUCTURE_CATEGORIES.BUILDING,
    dimensions: { width: 10, height: 3.8, depth: 8 },
    footprint: { width: 10.5, depth: 8.5 },
    wallThickness: 0.4,
    modules: [{ kind: 'wall', height: 3.8 }, { kind: 'roof' }],
    openings: [
      { side: 'S', start: 2, end: 4.3, type: 'door', height: 2.45 },
      { side: 'N', start: 1, end: 2.5, type: 'window', sill: 1, head: 2.2 },
    ],
    structural: { floors: 1 },
    interior: { rooms: 2 },
    exterior: { porch: true },
    metadata: { family: 'civilian' },
    colliders: [{ kind: 'wall', alive: true, solid: true }],
    generation: {
      weight: 3,
      themes: ['rotting-city'],
      placement: { minDistance: 12 },
    },
    ...overrides,
  } as StructureDefinitionInput
}

// Overrides are untyped: many tests pass invalid fields on purpose.
function createPropDefinition(overrides: object = {}) {
  return {
    id: 'barrel',
    name: 'Barrel',
    category: STRUCTURE_CATEGORIES.PROP,
    dimensions: { width: 1, height: 1.4, depth: 1 },
    colliders: [{ kind: 'barrel', alive: true, solid: true }],
    collision: { solid: true, kind: 'barrel' },
    interaction: { usable: false },
    destructibility: { destructible: true, maxHp: 26, score: 15 },
    explosive: true,
    explosion: {
      radius: 4.2,
      enemyDamage: 100,
      playerDamage: 34,
      structureDamage: 75,
    },
    environmentKind: 'barrel',
    ...overrides,
  } as StructureDefinitionInput
}

function expectDeeplyFrozen(value: object) {
  expect(Object.isFrozen(value)).toBe(true)
  for (const entry of Object.values(value)) {
    if (entry !== null && typeof entry === 'object') {
      expectDeeplyFrozen(entry)
    }
  }
}

describe('createStructureDefinition', () => {
  describe('normalization', () => {
    it('fills the building defaults of a minimal definition', () => {
      const definition = createStructureDefinition({
        id: 'shelter',
        category: STRUCTURE_CATEGORIES.BUILDING,
        dimensions: { width: 6, height: 3, depth: 4 },
      })

      expect(definition).toEqual({
        id: 'shelter',
        name: 'shelter',
        category: STRUCTURE_CATEGORIES.BUILDING,
        dimensions: { width: 6, height: 3, depth: 4 },
        footprint: { width: 6, depth: 4 },
        assetId: null,
        metadata: {},
        colliders: [],
        generation: { weight: 1, themes: null, placement: {} },
        wallThickness: 0.5,
        modules: [],
        openings: [],
        structural: {},
        interior: null,
        exterior: null,
        version: definition.version,
      })
      expect(definition.version).toMatch(/^v1-[0-9a-f]{8}$/)
    })

    it('fills the prop defaults of a minimal definition', () => {
      const definition = createStructureDefinition({
        id: 'rock',
        category: STRUCTURE_CATEGORIES.PROP,
        dimensions: { width: 2, height: 1, depth: 2 },
      })

      expect(definition).toEqual({
        id: 'rock',
        name: 'rock',
        category: STRUCTURE_CATEGORIES.PROP,
        dimensions: { width: 2, height: 1, depth: 2 },
        footprint: { width: 2, depth: 2 },
        assetId: null,
        metadata: {},
        colliders: [],
        generation: { weight: 1, themes: null, placement: {} },
        collision: { solid: true, kind: 'prop', map: true },
        interaction: {},
        destructibility: { destructible: false, maxHp: 0, score: 0 },
        explosive: false,
        explosion: null,
        environmentKind: null,
        version: definition.version,
      })
      expect(definition.version).toMatch(/^v1-[0-9a-f]{8}$/)
    })

    it('keeps the building fields of the input', () => {
      const definition = createStructureDefinition(createBuildingDefinition())

      expect(definition.name).toBe('House')
      expect(definition.footprint).toEqual({ width: 10.5, depth: 8.5 })
      expect(definition.wallThickness).toBe(0.4)
      expect(definition.modules).toEqual([
        { kind: 'wall', height: 3.8 },
        { kind: 'roof' },
      ])
      expect(definition.openings).toHaveLength(2)
      expect(definition.openings![0]).toEqual({
        side: 'S',
        start: 2,
        end: 4.3,
        type: 'door',
        height: 2.45,
        sill: null,
        head: null,
      })
      expect(definition.structural).toEqual({ floors: 1 })
      expect(definition.interior).toEqual({ rooms: 2 })
      expect(definition.exterior).toEqual({ porch: true })
      expect(definition.metadata).toEqual({ family: 'civilian' })
      expect(definition.colliders).toEqual([
        { kind: 'wall', alive: true, solid: true },
      ])
      expect(definition.generation).toEqual({
        weight: 3,
        themes: ['rotting-city'],
        placement: { minDistance: 12 },
      })
    })

    it('keeps the prop fields of the input', () => {
      const definition = createStructureDefinition(createPropDefinition())

      expect(definition.collision).toEqual({
        solid: true,
        kind: 'barrel',
        map: true,
      })
      expect(definition.interaction).toEqual({ usable: false })
      expect(definition.destructibility).toEqual({
        destructible: true,
        maxHp: 26,
        score: 15,
      })
      expect(definition.explosive).toBe(true)
      expect(definition.explosion).toEqual({
        radius: 4.2,
        enemyDamage: 100,
        playerDamage: 34,
        structureDamage: 75,
      })
      expect(definition.environmentKind).toBe('barrel')
    })

    it('keeps an optional asset id and defaults it to null', () => {
      expect(
        createStructureDefinition(
          createBuildingDefinition({ id: 'house', assetId: 'house-a' }),
        ).assetId,
      ).toBe('house-a')
      expect(
        createStructureDefinition(createBuildingDefinition()).assetId,
      ).toBeNull()
    })
  })

  describe('validation', () => {
    it('rejects missing, empty or non-plain definitions', () => {
      // @ts-expect-error deliberately invalid input
      expect(() => createStructureDefinition(null)).toThrow(TypeError)
      // @ts-expect-error deliberately invalid input
      expect(() => createStructureDefinition([])).toThrow(TypeError)
      // @ts-expect-error deliberately invalid input
      expect(() => createStructureDefinition('house')).toThrow(TypeError)
      expect(() =>
        // @ts-expect-error deliberately invalid input
        createStructureDefinition({
          category: STRUCTURE_CATEGORIES.PROP,
          dimensions: { width: 1, height: 1, depth: 1 },
        }),
      ).toThrow(/id must be a non-empty string/)
      expect(() =>
        createStructureDefinition(createBuildingDefinition({ id: '' })),
      ).toThrow(/id must be a non-empty string/)
      expect(() =>
        createStructureDefinition(createBuildingDefinition({ name: '' })),
      ).toThrow(/name must be a non-empty string/)
    })

    it('rejects unknown categories', () => {
      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({ category: 'wall' }),
        ),
      ).toThrow(/category must be one of building, prop/)
      expect(() =>
        createStructureDefinition(createBuildingDefinition({ category: null })),
      ).toThrow(/category must be one of/)
    })

    it('rejects invalid dimensions and footprints', () => {
      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({
            dimensions: { width: 0, height: 3, depth: 4 },
          }),
        ),
      ).toThrow(/dimensions\.width must be greater than 0/)
      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({
            dimensions: { width: 10, height: Number.NaN, depth: 4 },
          }),
        ),
      ).toThrow(/dimensions\.height must be a finite number/)
      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({ footprint: { width: -1, depth: 2 } }),
        ),
      ).toThrow(/footprint\.width must be greater than 0/)
    })

    it('rejects fields that do not belong to the category', () => {
      expect(() =>
        createStructureDefinition(createPropDefinition({ openings: [] })),
      ).toThrow(/unknown field "openings" for its category/)
      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({ explosive: true }),
        ),
      ).toThrow(/unknown field "explosive" for its category/)
      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({ explosions: { radius: 2 } }),
        ),
      ).toThrow(/unknown field "explosions" for its category/)
    })

    it('applies the building config rules of the Building class', () => {
      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({
            openings: [{ side: 'X', start: 1, end: 2, type: 'door' }],
          }),
        ),
      ).toThrow(/side must be one of N, S, E, W/)
      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({
            openings: [{ side: 'N', start: 1, end: 2, type: 'trapdoor' }],
          }),
        ),
      ).toThrow(/type must be one of door, window, gap/)
      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({ wallThickness: 0 }),
        ),
      ).toThrow(/wallThickness must be greater than 0/)
      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({ modules: [{ height: 2 }] }),
        ),
      ).toThrow(/module #0 kind must be a non-empty string/)
    })

    it('applies the prop config rules of the Prop class', () => {
      expect(() =>
        createStructureDefinition(createPropDefinition({ explosive: false })),
      ).toThrow(/cannot be defined when the prop is not explosive/)
      expect(() =>
        createStructureDefinition(
          createPropDefinition({ destructibility: { destructible: true } }),
        ),
      ).toThrow(/positive maxHp/)
      expect(() =>
        createStructureDefinition(
          createPropDefinition({ environmentKind: '' }),
        ),
      ).toThrow(/environmentKind must be a non-empty string/)
    })

    it('validates the generation data', () => {
      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({ generation: { weight: -1 } }),
        ),
      ).toThrow(/weight must be greater than or equal to 0/)
      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({ generation: { themes: 'rot' } }),
        ),
      ).toThrow(/themes must be an array of theme ids/)
      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({ generation: { themes: ['rot', 'rot'] } }),
        ),
      ).toThrow(/themes must not contain duplicates/)
      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({ generation: { themes: [''] } }),
        ),
      ).toThrow(/themes\[0\] must be a non-empty string/)
      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({ generation: { placement: 'far' } }),
        ),
      ).toThrow(/placement must be a plain object/)
    })

    it('validates the opening spec at definition time', () => {
      const withOpenings = (openings: {
        windows: number
        sill?: number
        head?: number
      }) =>
        createBuildingDefinition({
          generation: { placement: { openings } },
        })

      expect(() =>
        createStructureDefinition(
          withOpenings({ windows: 1, sill: 2, head: 1 }),
        ),
      ).toThrow(/head must be greater than sill/)
      expect(() =>
        createStructureDefinition(withOpenings({ windows: 1, sill: 2.5 })),
      ).toThrow(/sill 2.5, head 2.2/)
      expect(() =>
        createStructureDefinition(withOpenings({ windows: 1, head: 0.8 })),
      ).toThrow(/sill 1, head 0.8/)
      expect(() =>
        createStructureDefinition(withOpenings({ windows: 1, sill: 1.05 })),
      ).not.toThrow()
      expect(() =>
        createStructureDefinition(withOpenings({ windows: 1, head: 1.1 })),
      ).not.toThrow()
    })

    it('rejects duplicate and non-object collider descriptors', () => {
      const collider = { kind: 'wall', alive: true, solid: true }

      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({ colliders: [collider, collider] }),
        ),
      ).toThrow(/colliders must not contain duplicates/)
      expect(() =>
        createStructureDefinition(
          createBuildingDefinition({ colliders: ['wall'] }),
        ),
      ).toThrow(/colliders\[0\] must be an object/)
    })
  })

  describe('immutability and isolation', () => {
    it('deep-freezes the whole definition', () => {
      expectDeeplyFrozen(createStructureDefinition(createBuildingDefinition()))
      expectDeeplyFrozen(createStructureDefinition(createPropDefinition()))
    })

    it('clones the input data and never mutates or freezes the input', () => {
      const input = createBuildingDefinition()
      const snapshot = structuredClone(input)

      const definition = createStructureDefinition(input)

      expect(input).toEqual(snapshot)
      expect(Object.isFrozen(input)).toBe(false)
      expect(Object.isFrozen(input.dimensions)).toBe(false)
      expect(Object.isFrozen(input.colliders![0])).toBe(false)
      expect(definition.colliders[0]).not.toBe(input.colliders![0])
      expect(definition.dimensions).not.toBe(input.dimensions)
      expect(definition.metadata).not.toBe(input.metadata)
      expect(definition.generation).not.toBe(input.generation)

      input.colliders![0].kind = 'door'
      // @ts-expect-error deliberate write to a read-only view
      input.metadata!.family = 'military'
      input.dimensions.width = 99

      expect(definition.colliders[0].kind).toBe('wall')
      expect(definition.metadata.family).toBe('civilian')
      expect(definition.dimensions.width).toBe(10)
    })

    it('derives a stable version from the definition content, placement included', () => {
      const reference = createStructureDefinition(createBuildingDefinition())
      const same = createStructureDefinition(createBuildingDefinition())
      const moved = createStructureDefinition({
        ...createBuildingDefinition(),
        generation: {
          weight: 1,
          themes: null,
          placement: { tiles: { width: { min: 4, max: 6 } } },
        },
      })

      expect(reference.version).toBe(same.version)
      expect(moved.version).not.toBe(reference.version)
      expect(computeDefinitionVersion(reference)).toBe(reference.version)
    })

    it('refuses a version that does not match the definition content', () => {
      const definition = createStructureDefinition(createBuildingDefinition())

      expect(() =>
        createStructureDefinition({ ...definition, version: 'v1-00000000' }),
      ).toThrow(/version is derived from its content/)
    })

    it('verifies a saved version against the current definition', () => {
      const definition = createStructureDefinition(createBuildingDefinition())

      expect(verifyDefinitionVersion(definition, definition.version)).toBe(
        definition,
      )
      expect(() => verifyDefinitionVersion(definition, 'v1-00000000')).toThrow(
        /version mismatch/,
      )
    })

    it('re-validates an already normalized definition into an equivalent frozen one', () => {
      const definition = createStructureDefinition(createPropDefinition())

      const again = createStructureDefinition(definition)

      expect(again).toEqual(definition)
      expect(again).not.toBe(definition)
      expect(Object.isFrozen(again)).toBe(true)
    })
  })
})
