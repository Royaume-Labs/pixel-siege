import { describe, expect, it } from 'vitest'

import { createLegacyStructureRegistry } from './structures/legacy-buildings.js'
import { StructureRegistry } from './structures/structure-registry.js'
import { World } from './world.js'
import { WorldGenerator, drawPoolFor } from './world-generator.js'
import {
  WORLD_SAVE_FORMAT,
  createWorldSave,
  readWorldSave,
  restoreWorldFromSave,
} from './world-save.js'

function createWorld(
  registry = createLegacyStructureRegistry(),
  seed = 'ROYAUME',
) {
  const world = new World({ generator: new WorldGenerator({ registry }) })
  world.regenerate(seed)
  return world
}

describe('world save', () => {
  describe('writing', () => {
    it('stores the seed, the theme and the version of every used definition', () => {
      const registry = createLegacyStructureRegistry()
      const world = createWorld(registry)

      const save = createWorldSave(world, registry)

      expect(save.format).toBe(WORLD_SAVE_FORMAT)
      expect(save.seedStr).toBe(world.seedStr)
      expect(save.themeId).toBe(world.theme.id)
      expect(save.definitionVersions).toEqual(registry.versions())
      expect(save.definitionPool).toEqual(
        drawPoolFor(registry, world.theme.id).map((definition) => ({
          id: definition.id,
          version: definition.version,
        })),
      )
      expect(Object.isFrozen(save)).toBe(true)
      expect(() => {
        save.seedStr = 'HACKED'
      }).toThrow(TypeError)
    })

    it('only records the definitions the world actually used', () => {
      const registry = createLegacyStructureRegistry()
      const world = createWorld(registry)
      const used = [...new Set(world.structures.map((s) => s.definitionId))]

      const save = createWorldSave(world, registry)

      expect(Object.keys(save.definitionVersions).sort()).toEqual(
        used.slice().sort(),
      )
      // The ROYAUME world has no `lab`, so a definition it never used is
      // accepted as an extra registered definition without being recorded.
      const withUnused = addUnusedTower(registry)
      const saveWithUnused = createWorldSave(world, withUnused)
      expect(saveWithUnused.definitionVersions).toEqual(save.definitionVersions)
      expect(saveWithUnused.definitionVersions).not.toHaveProperty(
        'unused-tower',
      )
    })

    it('records the draw pool of the theme in registration order', () => {
      const registry = createLegacyStructureRegistry()
      const world = createWorld(registry)

      const save = createWorldSave(world, registry)

      expect(save.definitionPool.map((entry) => entry.id)).toEqual([
        'house',
        'warehouse',
        'lab',
        'bunker',
        'ruin',
        'tower',
      ])
      for (const entry of save.definitionPool) {
        expect(entry.version).toBe(registry.get(entry.id).version)
      }
      expect(Object.isFrozen(save.definitionPool)).toBe(true)
      expect(Object.isFrozen(save.definitionPool[0])).toBe(true)
    })

    it('leaves out the definitions the saved theme can never pick', () => {
      // The saved world uses the ruins theme: a desert-only definition and a
      // weight-0 definition never join the draw pool.
      const base = createLegacyStructureRegistry()
      const registry = withDefinitions(base, [
        towerVariant(base, {
          id: 'oasis-stall',
          themes: ['desert'],
          weight: 2,
        }),
        towerVariant(base, { id: 'unused-tower', themes: null, weight: 0 }),
      ])
      const world = createWorld(registry)

      const ids = createWorldSave(world, registry).definitionPool.map(
        (entry) => entry.id,
      )

      expect(ids).not.toContain('oasis-stall')
      expect(ids).not.toContain('unused-tower')
    })

    it('refuses a world whose structures come from an unknown definition', () => {
      const registry = createLegacyStructureRegistry()
      const world = createWorld(registry)
      const partial = new StructureRegistry()
      for (const definition of registry.list()) {
        if (definition.id === 'tower') continue
        partial.register(definition)
      }

      expect(() => createWorldSave(world, partial)).toThrow(
        'World structure definition "tower" is not registered',
      )
    })

    it('is plain JSON data and survives a round trip', () => {
      const registry = createLegacyStructureRegistry()
      const save = createWorldSave(createWorld(registry), registry)

      const serialized = JSON.parse(JSON.stringify(save))

      expect(serialized).toEqual(save)
      expect(readWorldSave(serialized, registry).seedStr).toBe(save.seedStr)
    })

    it('refuses a world that was never generated or was disposed', () => {
      const registry = createLegacyStructureRegistry()
      const fresh = new World({
        generator: new WorldGenerator({ registry }),
      })
      const disposed = createWorld(registry)
      disposed.dispose()

      expect(() => createWorldSave(fresh, registry)).toThrow('never generated')
      expect(() => createWorldSave(disposed, registry)).toThrow('disposed')
    })

    it('requires a registry exposing versions() and verifyVersions()', () => {
      const registry = createLegacyStructureRegistry()
      const world = createWorld(registry)

      expect(() => createWorldSave(world, {})).toThrow(TypeError)
      expect(() =>
        createWorldSave(world, { versions: registry.versions.bind(registry) }),
      ).toThrow(TypeError)
    })
  })

  describe('loading', () => {
    it('accepts a save whose definitions did not change', () => {
      const registry = createLegacyStructureRegistry()
      const save = createWorldSave(createWorld(registry), registry)

      const descriptor = readWorldSave(save, registry)

      expect(descriptor.seedStr).toBe(save.seedStr)
      expect(descriptor.themeId).toBe(save.themeId)
      expect(descriptor.definitionVersions).toEqual(save.definitionVersions)
      expect(Object.isFrozen(descriptor)).toBe(true)
    })

    it('refuses a save when a definition changed', () => {
      const registry = createLegacyStructureRegistry()
      const save = createWorldSave(createWorld(registry), registry)
      const drifted = createDriftedRegistry('house', {
        dimensions: { width: 12, height: 3.8, depth: 8 },
      })

      expect(() => readWorldSave(save, drifted)).toThrow('version mismatch')
    })

    it('ignores a definition the saved world never used', () => {
      const registry = createLegacyStructureRegistry()
      const world = createWorld(registry)
      const save = createWorldSave(world, addUnusedTower(registry))
      const driftedUnused = addUnusedTower(createLegacyStructureRegistry(), {
        dimensions: { width: 9, height: 9, depth: 9 },
      })

      expect(() => readWorldSave(save, driftedUnused)).not.toThrow()
      expect(readWorldSave(save, driftedUnused).seedStr).toBe(save.seedStr)
    })

    it('accepts a definition the saved theme can never pick', () => {
      const registry = createLegacyStructureRegistry()
      const save = createWorldSave(createWorld(registry), registry)
      const base = createLegacyStructureRegistry()
      const outOfTheme = {
        id: 'oasis-stall',
        themes: ['desert'],
        weight: 2,
      }

      const extended = withDefinitions(registry, [
        towerVariant(base, outOfTheme),
      ])
      const drifted = withDefinitions(createLegacyStructureRegistry(), [
        towerVariant(base, {
          ...outOfTheme,
          dimensions: { width: 9, height: 9, depth: 9 },
        }),
      ])

      // Out of the ruins theme, so neither its presence nor its content can
      // change what the saved seed generates.
      expect(() => readWorldSave(save, extended)).not.toThrow()
      expect(() => readWorldSave(save, drifted)).not.toThrow()
      expect(readWorldSave(save, extended).seedStr).toBe(save.seedStr)
    })

    it('refuses a save when an eligible definition was added', () => {
      const registry = createLegacyStructureRegistry()
      const save = createWorldSave(createWorld(registry), registry)
      const base = createLegacyStructureRegistry()

      const addedUniversal = withDefinitions(registry, [
        towerVariant(base, { id: 'extra-house', themes: null, weight: 1 }),
      ])
      const addedForTheme = withDefinitions(registry, [
        towerVariant(base, {
          id: 'ruins-gazebo',
          themes: ['ruins', 'desert'],
          weight: 1,
        }),
      ])

      expect(() => readWorldSave(save, addedUniversal)).toThrow(
        'Definition "extra-house" is eligible for theme "ruins" and was not in the saved pool',
      )
      expect(() => readWorldSave(save, addedForTheme)).toThrow(
        'Definition "ruins-gazebo" is eligible for theme "ruins" and was not in the saved pool',
      )
    })

    it('refuses a save when an eligible definition lost its weight', () => {
      // The PIXEL world never instantiates the lab, so only the draw pool can
      // catch that it was muted: weight 0 removes it from every pick.
      const registry = createLegacyStructureRegistry()
      const save = createWorldSave(createWorld(registry, 'PIXEL'), registry)
      const base = createLegacyStructureRegistry()
      const muted = new StructureRegistry()
      for (const definition of base.list()) {
        muted.register(
          definition.id === 'lab'
            ? towerVariant(base, { id: 'lab', themes: null, weight: 0 })
            : definition,
        )
      }

      expect(() => readWorldSave(save, muted)).toThrow(
        'Definition "lab" is no longer eligible for theme "desert"',
      )
    })

    it('refuses a save when an eligible definition that was never used disappeared', () => {
      // The PIXEL world never instantiates the lab, but the lab still takes
      // part in the draw pool: removing it changes the draw sequence.
      const registry = createLegacyStructureRegistry()
      const save = createWorldSave(createWorld(registry, 'PIXEL'), registry)
      const partial = new StructureRegistry()
      for (const definition of registry.list()) {
        if (definition.id === 'lab') continue
        partial.register(definition)
      }

      expect(() => readWorldSave(save, partial)).toThrow(
        'Saved pool definition "lab" is not registered',
      )
    })

    it('refuses a save when the draw pool order changed', () => {
      const registry = createLegacyStructureRegistry()
      const save = createWorldSave(createWorld(registry), registry)
      const definitions = registry.list()
      const reordered = new StructureRegistry()
      for (const definition of [definitions[5], ...definitions.slice(0, 5)]) {
        reordered.register(definition)
      }

      expect(() => readWorldSave(save, reordered)).toThrow(
        'World save pool order changed',
      )
    })

    it('refuses a save when an eligible definition the world never used changed', () => {
      // PIXEL does not instantiate the lab, but the lab is in the pool: its
      // content drives the weighted roll, so a drift must refuse the save.
      const registry = createLegacyStructureRegistry()
      const save = createWorldSave(createWorld(registry, 'PIXEL'), registry)
      const drifted = createDriftedRegistry('lab', { wallThickness: 0.7 })

      expect(() => readWorldSave(save, drifted)).toThrow('version mismatch')
    })

    it('refuses a save when a definition disappeared', () => {
      const registry = createLegacyStructureRegistry()
      const save = createWorldSave(createWorld(registry), registry)
      const partial = new StructureRegistry()
      for (const definition of registry.list()) {
        if (definition.id === 'tower') continue
        partial.register(definition)
      }

      expect(() => readWorldSave(save, partial)).toThrow(
        'Saved structure definition "tower" is not registered',
      )
    })

    it('rejects a save of an unknown format or with a broken shape', () => {
      const registry = createLegacyStructureRegistry()
      const save = createWorldSave(createWorld(registry), registry)

      expect(() => readWorldSave({ ...save, format: 99 }, registry)).toThrow(
        RangeError,
      )
      expect(() => readWorldSave({ ...save, extra: true }, registry)).toThrow(
        'unknown field',
      )
      expect(() => readWorldSave({ ...save, seedStr: '' }, registry)).toThrow(
        TypeError,
      )
      expect(() =>
        readWorldSave({ ...save, definitionVersions: { house: 3 } }, registry),
      ).toThrow(TypeError)
      expect(() =>
        readWorldSave({ ...save, definitionPool: 'house' }, registry),
      ).toThrow('definitionPool must be an array')
      expect(() =>
        readWorldSave(
          {
            ...save,
            definitionPool: [{ id: 'house', version: 'v1-0', extra: true }],
          },
          registry,
        ),
      ).toThrow('unknown field')
      expect(() =>
        readWorldSave(
          {
            ...save,
            definitionPool: [
              { id: 'house', version: 'v1-0' },
              { id: 'house', version: 'v1-0' },
            ],
          },
          registry,
        ),
      ).toThrow('lists "house" twice')
      expect(() =>
        readWorldSave({ ...save, themeId: 'nowhere' }, registry),
      ).toThrow(RangeError)
    })
  })

  describe('restoring', () => {
    it('rebuilds the exact same world from the save', () => {
      const registry = createLegacyStructureRegistry()
      const saved = createWorld(registry)
      const save = createWorldSave(saved, registry)
      const loaded = new World({
        generator: new WorldGenerator({ registry }),
      })

      restoreWorldFromSave(save, registry, loaded)

      expect(loaded.seedStr).toBe(saved.seedStr)
      expect(loaded.theme.id).toBe(saved.theme.id)
      expect(loaded.structures.map((entry) => entry.id)).toEqual(
        saved.structures.map((entry) => entry.id),
      )
      expect(
        loaded.structures.map((entry) => ({
          id: entry.id,
          definitionId: entry.definitionId,
          x: entry.position.x,
          z: entry.position.z,
        })),
      ).toEqual(
        saved.structures.map((entry) => ({
          id: entry.id,
          definitionId: entry.definitionId,
          x: entry.position.x,
          z: entry.position.z,
        })),
      )
      expect(loaded.colliders.length).toBe(saved.colliders.length)
    })

    it('regenerates the exact same structures from a save read back from JSON', () => {
      const registry = createLegacyStructureRegistry()
      const saved = createWorld(registry, 'SIEGE')
      const save = JSON.parse(JSON.stringify(createWorldSave(saved, registry)))
      const loaded = new World({
        generator: new WorldGenerator({ registry }),
      })

      restoreWorldFromSave(save, registry, loaded)

      const signature = (world) =>
        world.structures.map((entry) => ({
          id: entry.id,
          definitionId: entry.definitionId,
          x: entry.position.x,
          y: entry.position.y,
          z: entry.position.z,
          width: entry.dimensions.width,
          height: entry.dimensions.height,
          depth: entry.dimensions.depth,
        }))
      expect(signature(loaded)).toEqual(signature(saved))
      expect(loaded.chestSpots).toEqual(saved.chestSpots)
      expect(loaded.colliders.length).toBe(saved.colliders.length)
    })

    it('leaves the world untouched when a definition drifted', () => {
      const registry = createLegacyStructureRegistry()
      const save = createWorldSave(createWorld(registry), registry)
      const drifted = createDriftedRegistry('bunker', { wallThickness: 0.9 })
      const world = createWorld(drifted)
      world.regenerate('PIXEL')
      const before = world.structures.map((entry) => entry.id)

      expect(() => restoreWorldFromSave(save, drifted, world)).toThrow(
        'version mismatch',
      )
      expect(world.seedStr).toBe('PIXEL')
      expect(world.structures.map((entry) => entry.id)).toEqual(before)
    })

    it('leaves the world untouched when an eligible definition was added', () => {
      const registry = createLegacyStructureRegistry()
      const save = createWorldSave(createWorld(registry), registry)
      const base = createLegacyStructureRegistry()
      const extended = withDefinitions(registry, [
        towerVariant(base, { id: 'extra-house', themes: null, weight: 1 }),
      ])
      const world = createWorld(extended)
      world.regenerate('PIXEL')
      const before = world.structures.map((entry) => entry.id)

      expect(() => restoreWorldFromSave(save, extended, world)).toThrow(
        'was not in the saved pool',
      )
      expect(world.seedStr).toBe('PIXEL')
      expect(world.structures.map((entry) => entry.id)).toEqual(before)
    })

    it('refuses a registry that is not the one the world generator uses', () => {
      const registry = createLegacyStructureRegistry()
      const save = createWorldSave(createWorld(registry), registry)
      const other = createLegacyStructureRegistry()
      const world = createWorld(registry)
      world.regenerate('PIXEL')
      const before = world.structures.map((entry) => entry.id)

      expect(() => restoreWorldFromSave(save, other, world)).toThrow(
        'the registry the world generator was built with',
      )
      expect(world.seedStr).toBe('PIXEL')
      expect(world.structures.map((entry) => entry.id)).toEqual(before)
    })

    it('refuses a world whose generator carries no registry', () => {
      const registry = createLegacyStructureRegistry()
      const save = createWorldSave(createWorld(registry), registry)
      const withoutGenerator = new World()
      const customGenerator = new World({
        generator: { generate: () => ({}) },
      })

      expect(() =>
        restoreWorldFromSave(save, registry, withoutGenerator),
      ).toThrow('the registry the world generator was built with')
      expect(() =>
        restoreWorldFromSave(save, registry, customGenerator),
      ).toThrow('the registry the world generator was built with')
    })
  })
})

/**
 * Definition cloned from the legacy tower with overridden generation data
 * (`themes` and `weight` live inside `generation`), optionally drifting it.
 */
function towerVariant(registry, { id, themes = null, weight = 1, ...changes }) {
  const { version: _version, ...tower } = registry.get('tower')
  return {
    ...tower,
    ...changes,
    id,
    generation: { ...tower.generation, themes, weight },
  }
}

/** Copy of a registry with extra definitions appended, in order. */
function withDefinitions(registry, definitions) {
  const extended = new StructureRegistry()
  for (const definition of registry.list()) extended.register(definition)
  for (const definition of definitions) extended.register(definition)
  return extended
}

/**
 * Copy of a legacy registry with an extra `unused-tower` definition that is
 * never picked (weight 0), optionally drifting it.
 */
function addUnusedTower(registry, changes = {}) {
  const extended = new StructureRegistry()
  for (const definition of registry.list()) extended.register(definition)
  const { version: _version, ...tower } = registry.get('tower')
  extended.register({
    ...tower,
    ...changes,
    id: 'unused-tower',
    generation: { ...tower.generation, weight: 0 },
  })
  return extended
}

/** A legacy registry where one definition carries different content. */
function createDriftedRegistry(changedId, changes) {
  const registry = new StructureRegistry()
  for (const definition of createLegacyStructureRegistry().list()) {
    const { version: _version, ...data } = definition
    registry.register(
      definition.id === changedId ? { ...data, ...changes } : data,
    )
  }
  return registry
}
