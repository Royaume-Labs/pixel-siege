import { readFileSync } from 'node:fs'
import type { Collider } from '../collision/collider.ts'
import type { StructureConfig } from './structure.ts'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { STRUCTURE_CATEGORIES } from '../world-constants.ts'
import { Structure } from './structure.ts'

/** Minimal concrete subclass exercising the base class contract only. */
class TestStructure extends Structure {
  static category = STRUCTURE_CATEGORIES.PROP
}

// Structures accept plain collider descriptors, not only Collider instances.
function createCollider(overrides: object = {}) {
  return {
    kind: 'prop',
    minx: -0.5,
    maxx: 0.5,
    miny: 0,
    maxy: 1.4,
    minz: -0.5,
    maxz: 0.5,
    alive: true,
    solid: true,
    ...overrides,
  } as Collider
}

function createConfig(overrides: object = {}) {
  return {
    id: 'prop-1',
    definitionId: 'barrel',
    position: { x: 4, z: -2 },
    dimensions: { width: 1, height: 1.4, depth: 1 },
    colliders: [createCollider()],
    metadata: { team: 'neutral', tags: ['explosive'] },
    ...overrides,
  }
}

function createStructure(overrides: object = {}) {
  return new TestStructure(createConfig(overrides))
}

function createOwner() {
  const added: Collider[] = []
  const removed: Collider[] = []
  return {
    added,
    removed,
    addCollider(collider: Collider) {
      if (added.includes(collider)) return false
      added.push(collider)
      return true
    },
    removeCollider(collider: Collider) {
      const index = added.indexOf(collider)
      if (index === -1) return false
      added.splice(index, 1)
      removed.push(collider)
      return true
    },
  }
}

describe('Structure', () => {
  describe('construction', () => {
    it('is abstract and cannot be instantiated directly', () => {
      expect(() => new Structure(createConfig())).toThrow(/abstract/)
    })

    it('requires a subclass declaring a known static category', () => {
      class CategorylessStructure extends Structure {}

      expect(() => new CategorylessStructure(createConfig())).toThrow(
        /static category/,
      )
    })

    it('exposes the common structure fields', () => {
      const collider = createCollider()
      const structure = createStructure({ colliders: [collider] })

      expect(structure.id).toBe('prop-1')
      expect(structure.definitionId).toBe('barrel')
      expect(structure.type).toBe('barrel')
      expect(structure.category).toBe(STRUCTURE_CATEGORIES.PROP)
      expect(structure.position).toEqual({ x: 4, y: 0, z: -2 })
      expect(structure.rotation).toBe(0)
      expect(structure.dimensions).toEqual({ width: 1, height: 1.4, depth: 1 })
      expect(structure.footprint).toEqual({ width: 1, depth: 1 })
      expect(structure.metadata).toEqual({
        team: 'neutral',
        tags: ['explosive'],
      })
      expect(structure.assetId).toBeNull()
      expect(structure.colliders).toEqual([collider])
      expect(structure.colliderCount).toBe(1)
      expect(structure.state).toEqual({
        alive: true,
        destroyed: false,
        damageTaken: 0,
      })
      expect(structure.isAlive).toBe(true)
      expect(structure.isDestroyed).toBe(false)
      expect(structure.isDisposed).toBe(false)
    })

    it('accepts explicit rotation, footprint, y elevation and asset id', () => {
      const structure = createStructure({
        position: { x: 1, y: 2, z: 3 },
        rotation: Math.PI / 2,
        footprint: { width: 3, depth: 2 },
        assetId: 'ENVIRONMENT_BARREL',
        colliders: undefined,
      })

      expect(structure.position).toEqual({ x: 1, y: 2, z: 3 })
      expect(structure.rotation).toBe(Math.PI / 2)
      expect(structure.footprint).toEqual({ width: 3, depth: 2 })
      expect(structure.assetId).toBe('ENVIRONMENT_BARREL')
      expect(structure.colliders).toEqual([])
      expect(structure.colliderCount).toBe(0)
    })

    it('freezes every read-only value it exposes', () => {
      const structure = createStructure()

      expect(Object.isFrozen(structure.position)).toBe(true)
      expect(Object.isFrozen(structure.dimensions)).toBe(true)
      expect(Object.isFrozen(structure.footprint)).toBe(true)
      expect(Object.isFrozen(structure.metadata)).toBe(true)
      expect(Object.isFrozen(structure.metadata.tags)).toBe(true)
      expect(Object.isFrozen(structure.colliders)).toBe(true)
      expect(Object.isFrozen(structure.state)).toBe(true)
      // @ts-expect-error deliberate write to a read-only view
      expect(() => structure.colliders.push({})).toThrow(TypeError)
      expect(() => {
        // @ts-expect-error deliberate write to a read-only view
        structure.position.x = 10
      }).toThrow(TypeError)
      expect(() => {
        // @ts-expect-error deliberate write to a read-only view
        structure.dimensions.width = 10
      }).toThrow(TypeError)
      expect(() => {
        ;(structure.metadata.tags as string[]).push('mutated')
      }).toThrow(TypeError)
    })

    const invalidConfigs: [string, () => object | null, RegExp][] = [
      ['a non-object config', () => null, /config must be a plain object/],
      ['an array config', () => [], /config must be a plain object/],
      [
        'an empty id',
        () => createConfig({ id: '' }),
        /id must be a non-empty string/,
      ],
      [
        'an empty definitionId',
        () => createConfig({ definitionId: '' }),
        /definitionId must be a non-empty string/,
      ],
      [
        'a position without z',
        () => createConfig({ position: { x: 1 } }),
        /finite x and z/,
      ],
      [
        'a non-finite rotation',
        () => createConfig({ rotation: Number.NaN }),
        /rotation must be a finite number/,
      ],
      [
        'a zero width',
        () => createConfig({ dimensions: { width: 0, height: 1, depth: 1 } }),
        /width must be greater than 0/,
      ],
      [
        'a negative height',
        () => createConfig({ dimensions: { width: 1, height: -1, depth: 1 } }),
        /height must be greater than 0/,
      ],
      [
        'a missing depth',
        () => createConfig({ dimensions: { width: 1, height: 1 } }),
        /depth must be a finite number/,
      ],
      [
        'a zero footprint depth',
        () => createConfig({ footprint: { width: 1, depth: 0 } }),
        /depth must be greater than 0/,
      ],
      [
        'a non-object metadata',
        () => createConfig({ metadata: 'team' }),
        /metadata must be a plain object/,
      ],
      [
        'a function in metadata',
        () => createConfig({ metadata: { callback: () => {} } }),
        /plain data only/,
      ],
      [
        'an empty asset id',
        () => createConfig({ assetId: '' }),
        /assetId must be a non-empty string/,
      ],
      [
        'a non-array collider list',
        () => createConfig({ colliders: {} }),
        /colliders must be an array/,
      ],
      [
        'a non-object collider',
        () => createConfig({ colliders: ['wall'] }),
        /colliders\[0\] must be an object/,
      ],
    ]

    it.each(invalidConfigs)('rejects %s', (_label, build, message) => {
      expect(() => new TestStructure(build() as StructureConfig)).toThrow(
        message,
      )
    })

    it('rejects duplicate colliders in the same config', () => {
      const collider = createCollider()

      expect(() =>
        createStructure({ colliders: [collider, collider] }),
      ).toThrow(/must not contain duplicates/)
    })
  })

  describe('read-only state and damage hook', () => {
    it('records damage taken without destroying by default', () => {
      const structure = createStructure()

      expect(structure.applyDamage(12)).toBe(false)
      expect(structure.applyDamage(8)).toBe(false)

      expect(structure.damageTaken).toBe(20)
      expect(structure.state.damageTaken).toBe(20)
      expect(structure.isAlive).toBe(true)
      expect(structure.isDestroyed).toBe(false)
    })

    it('rejects invalid damage amounts', () => {
      const structure = createStructure()

      expect(() => structure.applyDamage(0)).toThrow(RangeError)
      expect(() => structure.applyDamage(-4)).toThrow(RangeError)
      expect(() => structure.applyDamage(Number.NaN)).toThrow(TypeError)
      // @ts-expect-error deliberately invalid input
      expect(() => structure.applyDamage('4')).toThrow(TypeError)
      expect(structure.damageTaken).toBe(0)
    })

    it('destroys the structure, deactivates colliders and stays idempotent', () => {
      const structure = createStructure()

      expect(structure.destroy()).toBe(true)
      expect(structure.destroy()).toBe(false)

      expect(structure.isAlive).toBe(false)
      expect(structure.isDestroyed).toBe(true)
      expect(structure.state).toEqual({
        alive: false,
        destroyed: true,
        damageTaken: 0,
      })
      for (const collider of structure.colliders) {
        expect(collider.alive).toBe(false)
        expect(collider.solid).toBe(false)
      }
    })

    it('ignores later damage once destroyed', () => {
      const structure = createStructure()
      structure.destroy()

      expect(structure.applyDamage(50)).toBe(false)
      expect(structure.damageTaken).toBe(0)
    })

    it('refreshes collider state for a destroyed structure only', () => {
      const structure = createStructure()
      const [collider] = structure.colliders

      expect(structure.refreshColliders()).toBe(1)
      expect(collider.alive).toBe(true)
      expect(collider.solid).toBe(true)

      structure.destroy()
      collider.alive = true
      collider.solid = true

      expect(structure.refreshColliders()).toBe(1)
      expect(collider.alive).toBe(false)
      expect(collider.solid).toBe(false)
    })
  })

  describe('collider ownership', () => {
    it('adds runtime colliders, ignores duplicates and rejects non-objects', () => {
      const structure = createStructure({ colliders: undefined })
      const collider = createCollider({ kind: 'barrel' })

      expect(structure.addCollider(collider)).toBe(true)
      expect(structure.addCollider(collider)).toBe(false)
      expect(structure.colliderCount).toBe(1)
      expect(structure.colliders).toEqual([collider])
      // @ts-expect-error deliberately invalid input
      expect(() => structure.addCollider(null)).toThrow(TypeError)
      // @ts-expect-error deliberately invalid input
      expect(() => structure.addCollider([])).toThrow(TypeError)
    })

    it('replaces the owned collider view whenever ownership changes', () => {
      const structure = createStructure()
      const initial = structure.colliders
      const collider = createCollider()

      expect(structure.colliders).toBe(initial)

      structure.addCollider(collider)

      expect(structure.colliders).not.toBe(initial)
      expect(structure.colliders).toHaveLength(2)

      const afterAdd = structure.colliders
      structure.removeCollider(collider)

      expect(structure.colliders).not.toBe(afterAdd)
      expect(structure.colliders).toEqual(initial)
    })

    it('removes one owned collider, deactivates it and ignores unknown ones', () => {
      const structure = createStructure()
      const [collider] = structure.colliders

      expect(structure.removeCollider(collider)).toBe(true)
      expect(structure.removeCollider(collider)).toBe(false)
      // @ts-expect-error deliberately invalid input
      expect(structure.removeCollider(null)).toBe(false)
      // @ts-expect-error deliberately invalid input
      expect(structure.removeCollider('collider')).toBe(false)

      expect(structure.colliders).toEqual([])
      expect(structure.colliderCount).toBe(0)
      expect(collider.alive).toBe(false)
      expect(collider.solid).toBe(false)
    })

    it('replaces the whole collider set in one operation', () => {
      const structure = createStructure()
      const [previous] = structure.colliders
      const first = createCollider({ kind: 'wall' })
      const second = createCollider({ kind: 'door' })

      expect(structure.replaceColliders([first, second])).toBe(structure)

      expect(structure.colliders).toEqual([first, second])
      expect(previous.alive).toBe(false)
      expect(previous.solid).toBe(false)
      expect(first.alive).toBe(true)
    })

    it('rejects invalid replacements', () => {
      const structure = createStructure()
      const collider = createCollider()

      // @ts-expect-error deliberately invalid input
      expect(() => structure.replaceColliders('collider')).toThrow(TypeError)
      expect(() => structure.replaceColliders([collider, collider])).toThrow(
        /must not contain duplicates/,
      )
      // @ts-expect-error deliberately invalid input
      expect(() => structure.replaceColliders([null])).toThrow(TypeError)
      expect(structure.colliders).toHaveLength(1)
    })

    it('notifies an attached collider owner of every ownership change', () => {
      const structure = createStructure({ colliders: undefined })
      const owner = createOwner()
      const collider = createCollider()

      structure.attachColliderOwner(owner)
      structure.addCollider(collider)
      expect(owner.added).toEqual([collider])

      const replacement = createCollider()
      structure.replaceColliders([replacement])
      expect(owner.added).toEqual([replacement])
      expect(owner.removed).toEqual([collider])

      structure.removeCollider(replacement)
      expect(owner.added).toEqual([])
    })

    it('registers existing colliders when an owner is attached late', () => {
      const structure = createStructure()
      const owner = createOwner()

      structure.attachColliderOwner(owner)

      expect(owner.added).toEqual(structure.colliders)
      expect(structure.attachColliderOwner(owner)).toBe(structure)
      expect(owner.added).toHaveLength(1)
    })

    it('validates the collider owner contract', () => {
      const structure = createStructure()

      // @ts-expect-error deliberately invalid input
      expect(() => structure.attachColliderOwner(null)).toThrow(TypeError)
      // @ts-expect-error deliberately invalid input
      expect(() => structure.attachColliderOwner({})).toThrow(
        /addCollider\(collider\) and removeCollider\(collider\)/,
      )
    })

    it('drops its colliders from the owner and detaches on destroy', () => {
      const structure = createStructure()
      const owner = createOwner()
      const [collider] = structure.colliders
      structure.attachColliderOwner(owner)

      expect(structure.destroy()).toBe(true)

      expect(owner.added).toEqual([])
      expect(owner.removed).toEqual([collider])
      expect(collider.alive).toBe(false)
      expect(collider.solid).toBe(false)
      expect(structure.isDestroyed).toBe(true)
      expect(structure.isDisposed).toBe(false)

      expect(structure.removeCollider(collider)).toBe(true)
      expect(owner.removed).toEqual([collider])
      expect(() => structure.addCollider(createCollider())).toThrow(
        /destroyed structure/,
      )
      expect(() => structure.replaceColliders([])).toThrow(
        /destroyed structure/,
      )
      expect(() => structure.attachColliderOwner(createOwner())).toThrow(
        /destroyed structure/,
      )
    })

    it('stops notifying the owner once detached', () => {
      const structure = createStructure()
      const owner = createOwner()
      structure.attachColliderOwner(owner)

      structure.detachColliderOwner()
      const collider = createCollider()
      structure.addCollider(collider)

      expect(owner.added).toHaveLength(1)
      expect(structure.colliders).toHaveLength(2)
    })
  })

  describe('disposal', () => {
    it('releases colliders, detaches the owner and is idempotent', () => {
      const structure = createStructure()
      const owner = createOwner()
      const [collider] = structure.colliders
      structure.attachColliderOwner(owner)

      structure.dispose()
      expect(() => structure.dispose()).not.toThrow()

      expect(structure.isDisposed).toBe(true)
      expect(structure.isAlive).toBe(false)
      expect(structure.colliders).toEqual([])
      expect(structure.colliderCount).toBe(0)
      expect(collider.alive).toBe(false)
      expect(collider.solid).toBe(false)
      expect(owner.removed).toEqual([])
    })

    it('keeps read-only getters usable after dispose', () => {
      const structure = createStructure()
      structure.dispose()

      expect(structure.id).toBe('prop-1')
      expect(structure.definitionId).toBe('barrel')
      expect(structure.category).toBe(STRUCTURE_CATEGORIES.PROP)
      expect(structure.position).toEqual({ x: 4, y: 0, z: -2 })
      expect(structure.dimensions).toEqual({ width: 1, height: 1.4, depth: 1 })
    })

    it('throws on every mutation after dispose', () => {
      const structure = createStructure()
      structure.dispose()
      const collider = createCollider()

      expect(() => structure.applyDamage(1)).toThrow(/disposed structure/)
      expect(() => structure.destroy()).toThrow(/disposed structure/)
      expect(() => structure.refreshColliders()).toThrow(/disposed structure/)
      expect(() => structure.addCollider(collider)).toThrow(
        /disposed structure/,
      )
      expect(() => structure.removeCollider(collider)).toThrow(
        /disposed structure/,
      )
      expect(() => structure.replaceColliders([collider])).toThrow(
        /disposed structure/,
      )
      expect(() => structure.attachColliderOwner(createOwner())).toThrow(
        /disposed structure/,
      )
    })
  })

  describe('instance independence', () => {
    it('never shares mutable state between two instances built from the same config', () => {
      const config = createConfig()
      const first = new TestStructure(config)
      const second = new TestStructure(config)

      expect(first).not.toBe(second)
      expect(first.colliders[0]).not.toBe(second.colliders[0])
      expect(first.metadata).not.toBe(second.metadata)
      expect(first.position).not.toBe(second.position)

      first.applyDamage(30)
      first.destroy()
      first.removeCollider(first.colliders[0])

      expect(second.damageTaken).toBe(0)
      expect(second.isDestroyed).toBe(false)
      expect(second.colliderCount).toBe(1)
      expect(second.colliders[0].alive).toBe(true)
    })

    it('never mutates or freezes the config it was built from', () => {
      const config = createConfig()
      const structure = new TestStructure(config)

      expect(Object.isFrozen(config)).toBe(false)
      expect(Object.isFrozen(config.metadata)).toBe(false)
      expect(Object.isFrozen(config.colliders[0])).toBe(false)
      expect(structure.colliders[0]).not.toBe(config.colliders[0])
      expect(structure.metadata).not.toBe(config.metadata)
    })
  })

  describe('domain constraints', () => {
    const sources = [
      './structure.ts',
      './structure-config.ts',
      './building.ts',
      './prop.ts',
    ].map((file) =>
      readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8'),
    )

    it('never uses Math.random()', () => {
      for (const source of sources) {
        expect(source).not.toMatch(/Math\.random\s*\(/)
      }
    })

    it('never depends on Three.js, the DOM or timers', () => {
      for (const source of sources) {
        expect(source).not.toMatch(/from\s+['"]three['"]/)
        expect(source).not.toMatch(/\b(document|window)\./)
        expect(source).not.toMatch(
          /\b(setTimeout|setInterval|requestAnimationFrame)\s*\(/,
        )
      }
    })
  })
})
