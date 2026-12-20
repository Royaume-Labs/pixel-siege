import { describe, expect, it } from 'vitest'

import { createLegacyStructureRegistry } from './structures/legacy-buildings.js'
import { StructureRegistry } from './structures/structure-registry.js'
import { World } from './world.js'
import { WorldGenerator } from './world-generator.js'
import {
  WORLD_SAVE_FORMAT,
  createWorldSave,
  readWorldSave,
  restoreWorldFromSave,
} from './world-save.js'

function createWorld(registry = createLegacyStructureRegistry()) {
  const world = new World({ generator: new WorldGenerator({ registry }) })
  world.regenerate('ROYAUME')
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
