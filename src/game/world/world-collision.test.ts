import { describe, expect, it } from 'vitest'

import type { ColliderConfig } from './collision/collider.ts'
import type { WorldGeneration } from './world.ts'
import { THEMES } from '../data/themes.ts'
import { Collider } from './collision/collider.ts'
import { createLegacyStructureRegistry } from './structures/legacy-buildings.ts'
import { STRUCTURE_CATEGORIES } from './world-constants.ts'
import { World } from './world.ts'
import { WorldGenerator } from './world-generator.ts'

function createBox({
  minx = 1,
  maxx = 3,
  miny = 0,
  maxy = 2,
  minz = 1,
  maxz = 3,
  ...rest
}: Partial<ColliderConfig> = {}) {
  return new Collider({ minx, maxx, miny, maxy, minz, maxz, ...rest })
}

function createGeneration(
  box: Collider,
  overrides: Partial<WorldGeneration> = {},
) {
  const structure = {
    id: 'box-1',
    definitionId: 'house',
    category: STRUCTURE_CATEGORIES.BUILDING,
    colliders: [box],
    dispose() {},
  }
  return {
    seedStr: 'ROYAUME',
    seed: 123,
    theme: THEMES[0],
    structures: [structure],
    colliders: [box],
    spawn: { x: 0, z: 0 },
    occupancy: new Int8Array(64 * 64),
    ...overrides,
    // The fake structure only carries what the World reads.
  } as WorldGeneration
}

function createWorldWithBox(box = createBox()) {
  const world = new World({
    generator: { generate: () => createGeneration(box) },
  })
  world.regenerate('TEST')
  return { world, box }
}

function createRealWorld(seed = 'ROYAUME') {
  const world = new World({
    generator: new WorldGenerator({
      registry: createLegacyStructureRegistry(),
    }),
  })
  world.regenerate(seed)
  return world
}

describe('World collision queries', () => {
  describe('collideCircle', () => {
    it('reports hits, support and resolution against the live colliders', () => {
      const { world } = createWorldWithBox()

      expect(world.collideCircle({ x: 0.5, z: 2 }, 0.6, 0.1, 1.7)).toEqual({
        hit: true,
        support: null,
      })
      expect(world.collideCircle({ x: 0, z: 2 }, 0.6, 0.1, 1.7)).toEqual({
        hit: false,
        support: null,
      })
      expect(world.collideCircle({ x: 2, z: 2 }, 0.6, 2, 1.7)).toEqual({
        hit: false,
        support: 2,
      })

      const pos = { x: 0.5, z: 2 }
      const result = world.collideCircle(pos, 0.6, 0.1, 1.7, true)
      expect(result.hit).toBe(true)
      expect(pos.x).toBeCloseTo(0.4, 12)
      expect(pos.z).toBe(2)
    })

    it('sees runtime collider changes immediately', () => {
      const { world, box } = createWorldWithBox()
      expect(world.collideCircle({ x: 0.5, z: 2 }, 0.6, 0.1, 1.7).hit).toBe(
        true,
      )
      box.setAlive(false)
      expect(world.collideCircle({ x: 0.5, z: 2 }, 0.6, 0.1, 1.7).hit).toBe(
        false,
      )
    })

    it('fills a caller-provided result object', () => {
      const { world } = createWorldWithBox()
      const out = { hit: false, support: null }
      const result = world.collideCircle(
        { x: 0.5, z: 2 },
        0.6,
        0.1,
        1.7,
        false,
        out,
      )
      expect(result).toBe(out)
      expect(out).toEqual({ hit: true, support: null })
    })
  })

  describe('rayWorld', () => {
    it('hits the nearest collider and honors skipCollider', () => {
      const { world, box } = createWorldWithBox()
      expect(world.rayWorld(0, 1, 2, 1, 0, 0, 10)).toEqual({
        t: 1,
        col: box,
        ground: false,
      })
      expect(world.rayWorld(0, 1, 2, 1, 0, 0, 10, box)).toBeNull()
    })

    it('returns the ground hit and the maxT miss', () => {
      const { world } = createWorldWithBox()
      expect(world.rayWorld(0, 5, 0, 0, -1, 0, 10)).toEqual({
        t: 5,
        col: null,
        ground: true,
      })
      expect(world.rayWorld(0, 1, 2, 1, 0, 0, 1)).toBeNull()
      expect(world.rayWorld(0, 1, 2, 0, 1, 0, 10)).toBeNull()
    })
  })

  describe('rayEnemies', () => {
    it('queries the caller enemy list without the world owning enemies', () => {
      const { world } = createWorldWithBox()
      const enemy = { id: 'e1', x: 0, y: 0, z: 5, radius: 1, height: 2 }
      const other = { id: 'e2', x: 0, y: 0, z: 8, radius: 1, height: 2 }
      expect(world.rayEnemies([enemy], 0, 1, 0, 0, 0, 1, 20)).toEqual({
        t: 4,
        e: enemy,
      })
      expect(
        world.rayEnemies([enemy, other], 0, 1, 0, 0, 0, 1, 20, [enemy]),
      ).toEqual({ t: 7, e: other })
      expect(world.structures.every((entry: object) => entry !== enemy)).toBe(
        true,
      )
    })
  })

  describe('collidersOfKind', () => {
    it('returns a frozen filtered snapshot ordered like the collection', () => {
      const wall = createBox({ kind: 'wall' })
      const roof = createBox({ kind: 'roof' })
      const wall2 = createBox({ kind: 'wall' })
      const structures = [wall, roof, wall2].map((collider, index) => ({
        id: `s-${index}`,
        definitionId: 'house',
        category: STRUCTURE_CATEGORIES.BUILDING,
        colliders: [collider],
        metadata: {},
        dispose() {},
      }))
      const world = new World({
        generator: {
          generate: () =>
            createGeneration(wall, {
              structures,
              colliders: [wall, roof, wall2],
            }),
        },
      })
      world.regenerate('TEST')
      const walls = world.collidersOfKind('wall')
      expect(walls).toEqual([wall, wall2])
      expect(Object.isFrozen(walls)).toBe(true)
      expect(world.collidersOfKind('prop')).toEqual([])
    })
  })

  describe('inert worlds', () => {
    it('returns inert results on a world that was never generated', () => {
      const world = new World()
      const pos = { x: 0.5, z: 2 }
      expect(world.collideCircle(pos, 0.6, 0.1, 1.7, true)).toEqual({
        hit: false,
        support: null,
      })
      expect(pos).toEqual({ x: 0.5, z: 2 })
      expect(world.rayWorld(0, 5, 0, 0, -1, 0, 10)).toBeNull()
      expect(
        world.rayEnemies(
          [{ id: 'e', x: 0, y: 0, z: 5, radius: 1, height: 2 }],
          0,
          1,
          0,
          0,
          0,
          1,
          20,
        ),
      ).toBeNull()
      expect(world.collidersOfKind('wall')).toEqual([])
      expect(Object.isFrozen(world.collidersOfKind('wall'))).toBe(true)
    })

    it('returns inert results on a disposed world', () => {
      const { world } = createWorldWithBox()
      world.dispose()
      const pos = { x: 2, z: 2 }
      expect(world.collideCircle(pos, 0.6, 0.1, 1.7, true)).toEqual({
        hit: false,
        support: null,
      })
      expect(pos).toEqual({ x: 2, z: 2 })
      expect(world.rayWorld(0, 5, 0, 0, -1, 0, 10)).toBeNull()
      expect(world.rayWorld(0, 1, 2, 1, 0, 0, 10)).toBeNull()
      expect(
        world.rayEnemies(
          [{ id: 'e', x: 0, y: 0, z: 5, radius: 1, height: 2 }],
          0,
          1,
          0,
          0,
          0,
          1,
          20,
        ),
      ).toBeNull()
      expect(world.collidersOfKind('wall')).toEqual([])
    })
  })

  describe('lifecycle isolation', () => {
    it('drops every stale collider after regenerate()', () => {
      let box = createBox()
      const world = new World({
        generator: { generate: () => createGeneration(box) },
      })
      world.regenerate('FIRST')
      expect(world.rayWorld(0, 1, 2, 1, 0, 0, 10)).not.toBeNull()

      box = createBox({ minx: -6, maxx: -4, minz: -6, maxz: -4 })
      world.regenerate('SECOND')
      expect(world.rayWorld(0, 1, 2, 1, 0, 0, 10)).toBeNull()
      expect(world.rayWorld(-2, 1, -5, -1, 0, 0, 10)?.t).toBe(2)
      expect(world.collidersOfKind('wall')).toHaveLength(1)
    })

    it('keeps two coexisting worlds independent', () => {
      const first = createWorldWithBox().world
      const second = createWorldWithBox(
        createBox({ minx: -8, maxx: -6, minz: -8, maxz: -6 }),
      ).world

      expect(first.rayWorld(0, 1, 2, 1, 0, 0, 10)?.t).toBe(1)
      expect(second.rayWorld(0, 1, 2, 1, 0, 0, 10)).toBeNull()
      expect(second.rayWorld(-2, 1, -7, -1, 0, 0, 10)?.t).toBe(4)

      first.dispose()
      expect(second.rayWorld(-2, 1, -7, -1, 0, 0, 10)?.t).toBe(4)
    })
  })

  describe('generated world', () => {
    it('exposes the legacy border colliders and the free spawn plaza', () => {
      const world = createRealWorld()
      const borders = world.collidersOfKind('border')
      expect(borders).toHaveLength(4)
      expect(
        world.collideCircle(
          { x: world.spawn.x, z: world.spawn.z },
          0.3,
          0,
          1.7,
        ),
      ).toEqual({ hit: false, support: null })
      expect(world.collidersOfKind('wall').length).toBeGreaterThan(0)
    })

    it('hits the world geometry from the spawn point', () => {
      const world = createRealWorld()
      const hit = world.rayWorld(
        world.spawn.x,
        1.5,
        world.spawn.z,
        1,
        0,
        0,
        200,
      )
      expect(hit).not.toBeNull()
      expect(hit!.ground).toBe(false)
      expect(hit!.col).toBeInstanceOf(Collider)
      expect(
        world.rayWorld(world.spawn.x, 5, world.spawn.z, 0, -1, 0, 200),
      ).toEqual({ t: 5, col: null, ground: true })
    })

    it('is deterministic for a given seed', () => {
      const first = createRealWorld('ROYAUME')
      const second = createRealWorld('ROYAUME')
      const cast = (world: World) =>
        world.rayWorld(0, 1.5, 0, 0.3, -0.05, 1, 200)?.t
      expect(cast(first)).toBe(cast(second))
    })
  })
})
