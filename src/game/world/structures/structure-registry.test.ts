import { describe, expect, it } from 'vitest'

import { STRUCTURE_CATEGORIES } from '../world-constants.ts'
import { Building } from './building.ts'
import { Prop } from './prop.ts'
import { StructureRegistry } from './structure-registry.ts'

function createHouseDefinition(overrides = {}) {
  return {
    id: 'house',
    name: 'House',
    category: STRUCTURE_CATEGORIES.BUILDING,
    dimensions: { width: 10, height: 3.8, depth: 8 },
    wallThickness: 0.4,
    modules: [{ kind: 'wall' }, { kind: 'roof' }],
    openings: [
      { side: 'S', start: 2, end: 4.3, type: 'door', height: 2.45 },
      { side: 'N', start: 1, end: 2.5, type: 'window' },
    ],
    colliders: [{ kind: 'wall', alive: true, solid: true }],
    metadata: { family: 'civilian' },
    generation: { weight: 3, themes: ['rotting-city'] },
    ...overrides,
  }
}

function createBarrelDefinition(overrides = {}) {
  return {
    id: 'barrel',
    name: 'Barrel',
    category: STRUCTURE_CATEGORIES.PROP,
    dimensions: { width: 1, height: 1.4, depth: 1 },
    colliders: [{ kind: 'barrel', alive: true, solid: true }],
    collision: { solid: true, kind: 'barrel' },
    destructibility: { destructible: true, maxHp: 26, score: 15 },
    explosive: true,
    explosion: { radius: 4.2, enemyDamage: 100 },
    environmentKind: 'barrel',
    metadata: { hazard: true },
    generation: { weight: 2, themes: ['rotting-city', 'ice-age'] },
    ...overrides,
  }
}

function createRegistry() {
  const registry = new StructureRegistry()
  registry.register(createHouseDefinition())
  registry.register(createBarrelDefinition())
  return registry
}

describe('StructureRegistry', () => {
  describe('registration', () => {
    it('starts empty', () => {
      const registry = new StructureRegistry()

      expect(registry.size).toBe(0)
      expect(registry.definitions).toEqual([])
      expect(registry.has('house')).toBe(false)
      expect(registry.get('house')).toBeNull()
      expect(registry.list()).toEqual([])
    })

    it('registers a definition and returns the frozen normalized definition', () => {
      const registry = new StructureRegistry()

      const registered = registry.register({
        id: 'shelter',
        category: STRUCTURE_CATEGORIES.BUILDING,
        dimensions: { width: 6, height: 3, depth: 4 },
      })

      expect(registered.name).toBe('shelter')
      expect(registered.footprint).toEqual({ width: 6, depth: 4 })
      expect(Object.isFrozen(registered)).toBe(true)
      expect(Object.isFrozen(registered.dimensions)).toBe(true)
      expect(registry.size).toBe(1)
      expect(registry.has('shelter')).toBe(true)
      expect(registry.get('shelter')).toBe(registered)
      expect(registry.definitions).toEqual([registered])
      expect(Object.isFrozen(registry.definitions)).toBe(true)
    })

    it('refuses duplicate ids and keeps the first definition', () => {
      const registry = createRegistry()
      const original = registry.get('house')

      expect(() =>
        registry.register(createHouseDefinition({ name: 'Other house' })),
      ).toThrow(/definition "house" is already registered/)
      expect(() => registry.register(original!)).toThrow(/already registered/)

      expect(registry.size).toBe(2)
      expect(registry.get('house')).toBe(original)
      expect(registry.get('house')!.name).toBe('House')
    })

    it('never registers an invalid definition', () => {
      const registry = new StructureRegistry()

      // @ts-expect-error deliberately invalid input
      expect(() => registry.register({ id: 'house' })).toThrow(TypeError)
      expect(() =>
        registry.register(createHouseDefinition({ category: 'prop-pro' })),
      ).toThrow(/category must be one of/)
      expect(() =>
        registry.register(createBarrelDefinition({ openings: [] })),
      ).toThrow(/unknown field "openings"/)
      expect(() =>
        registry.register(
          createBarrelDefinition({ id: 'crate', explosive: false }),
        ),
      ).toThrow(/cannot be defined when the prop is not explosive/)

      expect(registry.size).toBe(0)
      expect(registry.has('house')).toBe(false)
    })

    it('does not share anything between two registries', () => {
      const first = createRegistry()
      const second = new StructureRegistry()
      second.register(createHouseDefinition({ name: 'Second house' }))
      second.register({
        id: 'tower',
        category: 'building',
        dimensions: { width: 4, height: 12, depth: 4 },
      })

      expect(first.size).toBe(2)
      expect(second.size).toBe(2)
      expect(first.get('house')).not.toBe(second.get('house'))
      expect(first.get('house')!.name).toBe('House')
      expect(second.get('house')!.name).toBe('Second house')
      expect(first.has('tower')).toBe(false)
      expect(second.has('barrel')).toBe(false)
      expect(first.list().map((entry) => entry.id)).toEqual(['house', 'barrel'])
      expect(second.list().map((entry) => entry.id)).toEqual(['house', 'tower'])
    })

    it('answers unknown ids with null or false', () => {
      const registry = createRegistry()

      expect(registry.get('bunker')).toBeNull()
      // @ts-expect-error deliberately invalid input
      expect(registry.get(null)).toBeNull()
      // @ts-expect-error deliberately invalid input
      expect(registry.get(42)).toBeNull()
      expect(registry.has('bunker')).toBe(false)
      expect(registry.has(undefined)).toBe(false)
    })
  })

  describe('definition validation', () => {
    it('refuses a definition whose opening spec has head below sill', () => {
      const registry = new StructureRegistry()

      expect(() =>
        registry.register(
          createHouseDefinition({
            generation: {
              weight: 3,
              themes: ['rotting-city'],
              placement: { openings: { doors: 1, windows: 2, sill: 2.6 } },
            },
          }),
        ),
      ).toThrow(/head must be greater than sill/)
      expect(registry.size).toBe(0)
    })
  })

  describe('listing', () => {
    function createFilledRegistry() {
      const registry = new StructureRegistry()
      registry.register(createHouseDefinition())
      registry.register(
        createHouseDefinition({
          id: 'bunker',
          name: 'Bunker',
          generation: { weight: 1, themes: null },
        }),
      )
      registry.register(createBarrelDefinition())
      registry.register(
        createBarrelDefinition({
          id: 'crate',
          name: 'Crate',
          generation: { weight: 1, themes: ['ice-age'] },
        }),
      )
      return registry
    }

    it('lists every definition in registration order', () => {
      const registry = createFilledRegistry()

      const all = registry.list()

      expect(all.map((entry) => entry.id)).toEqual([
        'house',
        'bunker',
        'barrel',
        'crate',
      ])
      expect(Object.isFrozen(all)).toBe(true)
    })

    it('filters by category', () => {
      const registry = createFilledRegistry()

      expect(registry.list({ category: 'building' }).map((d) => d.id)).toEqual([
        'house',
        'bunker',
      ])
      expect(registry.list({ category: 'prop' }).map((d) => d.id)).toEqual([
        'barrel',
        'crate',
      ])
      expect(
        registry.list({ category: STRUCTURE_CATEGORIES.PROP }),
      ).toHaveLength(2)
    })

    it('filters by theme and treats an unrestricted definition as universal', () => {
      const registry = createFilledRegistry()

      expect(registry.list({ theme: 'ice-age' }).map((d) => d.id)).toEqual([
        'bunker',
        'barrel',
        'crate',
      ])
      expect(registry.list({ theme: 'rotting-city' }).map((d) => d.id)).toEqual(
        ['house', 'bunker', 'barrel'],
      )
      expect(registry.list({ theme: 'desert' }).map((d) => d.id)).toEqual([
        'bunker',
      ])
    })

    it('combines the category and theme filters', () => {
      const registry = createFilledRegistry()

      expect(
        registry.list({ category: 'prop', theme: 'ice-age' }).map((d) => d.id),
      ).toEqual(['barrel', 'crate'])
      expect(
        registry.list({ category: 'building', theme: 'rot' }).map((d) => d.id),
      ).toEqual(['bunker'])
    })

    it('validates its filters', () => {
      const registry = createFilledRegistry()

      // @ts-expect-error deliberately invalid input
      expect(() => registry.list({ category: 'wall' })).toThrow(
        /category filter must be one of building, prop/,
      )
      expect(() => registry.list({ theme: '' })).toThrow(
        /theme must be a non-empty string/,
      )
      // @ts-expect-error deliberately invalid input
      expect(() => registry.list({ kind: 'building' })).toThrow(
        /unknown structure registry filter "kind"/i,
      )
      // @ts-expect-error deliberately invalid input
      expect(() => registry.list('building')).toThrow(TypeError)
    })
  })

  describe('instance factory', () => {
    it('instantiates a Building or a Prop from the definition category', () => {
      const registry = createRegistry()

      const house = registry.create('house', {
        position: { x: -8, z: 6 },
      }) as Building
      const barrel = registry.create('barrel', {
        position: { x: 2, z: 3 },
      }) as Prop

      expect(house).toBeInstanceOf(Building)
      expect(house.definitionId).toBe('house')
      expect(house.type).toBe('house')
      expect(house.dimensions).toEqual({ width: 10, height: 3.8, depth: 8 })
      expect(house.wallThickness).toBe(0.4)
      expect(house.modules).toEqual([{ kind: 'wall' }, { kind: 'roof' }])
      expect(house.openings).toHaveLength(2)
      expect(house.metadata).toEqual({ family: 'civilian' })
      expect(house.position).toEqual({ x: -8, y: 0, z: 6 })
      expect(house.entrances.map((entry) => entry.id)).toEqual(['door-S-0'])

      expect(barrel).toBeInstanceOf(Prop)
      expect(barrel.definitionId).toBe('barrel')
      expect(barrel.explosive).toBe(true)
      expect(barrel.explosion).toEqual({
        radius: 4.2,
        enemyDamage: 100,
        playerDamage: 0,
        structureDamage: 0,
      })
      expect(barrel.hp).toBe(26)
      expect(barrel.maxHp).toBe(26)
      expect(barrel.environmentKind).toBe('barrel')
    })

    it('applies instance overrides on top of the definition', () => {
      const registry = createRegistry()

      const house = registry.create('house', {
        id: 'house-7',
        position: { x: 12, y: 0.5, z: -4 },
        rotation: 1.5,
        assetId: 'house-b',
        metadata: { family: 'military' },
        openings: [{ side: 'E', start: 1, end: 3, type: 'door' }],
        colliders: [{ kind: 'wall', alive: true, solid: true }],
      }) as Building

      expect(house.id).toBe('house-7')
      expect(house.position).toEqual({ x: 12, y: 0.5, z: -4 })
      expect(house.rotation).toBe(1.5)
      expect(house.assetId).toBe('house-b')
      expect(house.metadata).toEqual({ family: 'military' })
      expect(house.openings).toHaveLength(1)
      expect(house.entrances.map((entry) => entry.id)).toEqual(['door-E-0'])
      expect(house.colliders).toHaveLength(1)
      expect(registry.get('house')!.openings).toHaveLength(2)
      expect(registry.get('house')!.assetId).toBeNull()

      const barrel = registry.create('barrel', {
        destructibility: { destructible: true, maxHp: 10, score: 5 },
        collision: { solid: false, kind: 'barrel' },
      }) as Prop
      expect(barrel.maxHp).toBe(10)
      expect(barrel.hp).toBe(10)
      expect(barrel.collision).toEqual({
        solid: false,
        kind: 'barrel',
        map: true,
      })
    })

    it('generates unique instance ids when none is given', () => {
      const registry = createRegistry()

      const first = registry.create('barrel') as Prop
      const second = registry.create('barrel') as Prop

      expect(first.id).toBe('barrel-1')
      expect(second.id).toBe('barrel-2')
      expect(first.id).not.toBe(second.id)
    })

    it('refuses overrides that would change the definition identity', () => {
      const registry = createRegistry()

      expect(() =>
        registry.create('house', { definitionId: 'bunker' }),
      ).toThrow(/cannot change "definitionId"/)
      // @ts-expect-error deliberately invalid input
      expect(() => registry.create('house', { category: 'prop' })).toThrow(
        /cannot change "category"/,
      )
      expect(() =>
        registry.create('house', { openings: [], explosive: true }),
      ).toThrow(/Unknown override "explosive"/)
      expect(() => registry.create('barrel', { openings: [] })).toThrow(
        /Unknown override "openings"/,
      )
      // @ts-expect-error deliberately invalid input
      expect(() => registry.create('house', { hull: 2 })).toThrow(
        /Unknown override "hull"/,
      )
      // @ts-expect-error deliberately invalid input
      expect(() => registry.create('house', null)).toThrow(TypeError)
      // @ts-expect-error deliberately invalid input
      expect(() => registry.create('house', [])).toThrow(TypeError)
    })

    it('refuses unknown or invalid definition ids', () => {
      const registry = createRegistry()

      expect(() => registry.create('bunker')).toThrow(RangeError)
      expect(() => registry.create('bunker')).toThrow(
        /Unknown structure definition "bunker"/,
      )
      expect(() => registry.create('')).toThrow(TypeError)
      // @ts-expect-error deliberately invalid input
      expect(() => registry.create(null)).toThrow(TypeError)
    })

    it('instantiates any newly registered type without touching the registry', () => {
      const registry = createRegistry()

      registry.register({
        id: 'observatory',
        category: STRUCTURE_CATEGORIES.BUILDING,
        dimensions: { width: 8, height: 6, depth: 8 },
        modules: [{ kind: 'dome' }],
        openings: [{ side: 'N', start: 3, end: 5, type: 'door' }],
      })
      registry.register({
        id: 'generator',
        category: STRUCTURE_CATEGORIES.PROP,
        dimensions: { width: 2, height: 2, depth: 2 },
        destructibility: { destructible: true, maxHp: 80, score: 40 },
        environmentKind: 'generator',
      })

      const observatory = registry.create('observatory') as Building
      const generator = registry.create('generator') as Prop

      expect(observatory).toBeInstanceOf(Building)
      expect(observatory.definitionId).toBe('observatory')
      expect(observatory.modules).toEqual([{ kind: 'dome' }])
      expect(observatory.openings[0].type).toBe('door')
      expect(generator).toBeInstanceOf(Prop)
      expect(generator.definitionId).toBe('generator')
      expect(generator.maxHp).toBe(80)
      expect(generator.environmentKind).toBe('generator')
      expect(registry.list({ category: 'building' })).toHaveLength(2)
    })
  })

  describe('definition versions', () => {
    it('snapshots the version of every definition in registration order', () => {
      const registry = createRegistry()

      const versions = registry.versions()

      expect(Object.keys(versions)).toEqual(['house', 'barrel'])
      expect(versions.house).toBe(registry.get('house')!.version)
      expect(versions.barrel).toBe(registry.get('barrel')!.version)
      expect(Object.isFrozen(versions)).toBe(true)
    })

    it('returns an independent snapshot per call', () => {
      const registry = createRegistry()
      const first = registry.versions()

      registry.register(createBarrelDefinition({ id: 'crate' }))

      expect(Object.keys(first)).toEqual(['house', 'barrel'])
      expect(Object.keys(registry.versions())).toEqual([
        'house',
        'barrel',
        'crate',
      ])
    })

    it('accepts a save whose versions match the registered definitions', () => {
      const registry = createRegistry()

      expect(registry.verifyVersions(registry.versions())).toBe(true)
      expect(
        registry.verifyVersions({ house: registry.get('house')!.version }),
      ).toBe(true)
      expect(registry.verifyVersions({})).toBe(true)
    })

    it('refuses a save when a definition changed', () => {
      const saved = createRegistry().versions()
      const drifted = new StructureRegistry()
      drifted.register(
        createHouseDefinition({
          dimensions: { width: 12, height: 3.8, depth: 8 },
        }),
      )

      expect(() => drifted.verifyVersions(saved)).toThrow('version mismatch')
    })

    it('refuses a save when a definition is not registered anymore', () => {
      const registry = createRegistry()
      const saved = {
        ...registry.versions(),
        tower: 'v1-00000000',
      }

      expect(() => registry.verifyVersions(saved)).toThrow(RangeError)
      expect(() => registry.verifyVersions(saved)).toThrow(
        'Saved structure definition "tower" is not registered',
      )
    })

    it('rejects invalid version records', () => {
      const registry = createRegistry()

      // @ts-expect-error deliberately invalid input
      expect(() => registry.verifyVersions(null)).toThrow(TypeError)
      // @ts-expect-error deliberately invalid input
      expect(() => registry.verifyVersions([])).toThrow(TypeError)
      // @ts-expect-error deliberately invalid input
      expect(() => registry.verifyVersions({ house: 42 })).toThrow(
        'Saved version of definition "house"',
      )
      expect(() => registry.verifyVersions({ house: '' })).toThrow(TypeError)
    })
  })

  describe('instance isolation', () => {
    it('never shares mutable state between two instances of the same definition', () => {
      const registry = createRegistry()
      const first = registry.create('barrel', {
        position: { x: 1, z: 1 },
      }) as Prop
      const second = registry.create('barrel', {
        position: { x: 1, z: 1 },
      }) as Prop

      expect(first).not.toBe(second)
      expect(first.colliders[0]).not.toBe(second.colliders[0])
      expect(first.metadata).not.toBe(second.metadata)
      expect(first.position).not.toBe(second.position)

      expect(first.applyDamage(26)).toBe(true)
      first.removeCollider(first.colliders[0])

      expect(first.isDestroyed).toBe(true)
      expect(first.colliders).toEqual([])
      expect(second.isDestroyed).toBe(false)
      expect(second.hp).toBe(26)
      expect(second.colliders).toHaveLength(1)
      expect(second.colliders[0].alive).toBe(true)
      expect(second.metadata).toEqual({ hazard: true })
      expect(Object.isFrozen(second.metadata)).toBe(true)
    })

    it('clones the definition colliders per instance and leaves the definition untouched', () => {
      const registry = createRegistry()
      const definition = registry.get('barrel')
      const first = registry.create('barrel') as Prop
      const second = registry.create('barrel') as Prop

      expect(first.colliders[0]).not.toBe(definition!.colliders[0])
      expect(first.colliders[0]).not.toBe(second.colliders[0])

      first.colliders[0].kind = 'debris'
      first.colliders[0].alive = false

      expect(definition!.colliders[0]).toEqual({
        kind: 'barrel',
        alive: true,
        solid: true,
      })
      expect(second.colliders[0].kind).toBe('barrel')
      expect(second.colliders[0].alive).toBe(true)
      expect(Object.isFrozen(definition!.colliders[0])).toBe(true)
    })

    it('never exposes a mutable reference to a registered definition', () => {
      const registry = createRegistry()
      const definition = registry.get('house')

      expect(Object.isFrozen(definition)).toBe(true)
      expect(Object.isFrozen(definition!.openings![0])).toBe(true)
      expect(Object.isFrozen(definition!.generation)).toBe(true)
      expect(() => {
        // @ts-expect-error deliberate write to a read-only view
        definition!.name = 'Hacked'
      }).toThrow(TypeError)
      expect(registry.get('house')!.name).toBe('House')
    })
  })
})
