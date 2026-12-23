import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { THEMES } from '../data/themes.ts'
import { Collider } from './collision/collider.ts'
import { Building } from './structures/building.ts'
import { Prop } from './structures/prop.ts'
import {
  MAP_SIZE,
  STRUCTURE_CATEGORIES,
  type StructureCategory,
} from './world-constants.ts'
import {
  World,
  type GenerateOptions,
  type StructureInstance,
  type WorldGeneration,
} from './world.ts'

/** Stand-in structure that counts its disposals. */
interface FakeStructure extends StructureInstance {
  disposeCalls: number
}

let colliderSequence = 0

function createCollider(label: string) {
  colliderSequence += 1
  const collider = new Collider({
    minx: 0,
    maxx: 0,
    miny: 0,
    maxy: 0,
    minz: 0,
    maxz: 0,
  })
  return Object.assign(collider, { id: `collider-${colliderSequence}`, label })
}

function createStructure({
  id,
  definitionId = 'house',
  category = STRUCTURE_CATEGORIES.BUILDING,
  colliderCount = 1,
}: {
  id: string
  definitionId?: string
  category?: StructureCategory
  colliderCount?: number
}): FakeStructure {
  const colliders = Array.from({ length: colliderCount }, () =>
    createCollider(id),
  )
  return {
    id,
    definitionId,
    category,
    colliders,
    metadata: {},
    disposeCalls: 0,
    dispose(this: FakeStructure) {
      this.disposeCalls += 1
    },
  }
}

function createGeneration(
  overrides: Partial<WorldGeneration> = {},
): WorldGeneration {
  const house = createStructure({
    id: 'building-1',
    definitionId: 'house',
    category: STRUCTURE_CATEGORIES.BUILDING,
    colliderCount: 2,
  })
  const bunker = createStructure({
    id: 'building-2',
    definitionId: 'bunker',
    category: STRUCTURE_CATEGORIES.BUILDING,
  })
  const barrel = createStructure({
    id: 'prop-1',
    definitionId: 'barrel',
    category: STRUCTURE_CATEGORIES.PROP,
  })
  const crate = createStructure({
    id: 'prop-2',
    definitionId: 'crate',
    category: STRUCTURE_CATEGORIES.PROP,
  })
  const structures = [house, bunker, barrel, crate]
  const occupancy = new Int8Array(MAP_SIZE * MAP_SIZE)
  occupancy[MAP_SIZE * 10 + 10] = 1

  return {
    seedStr: 'ROYAUME',
    seed: 123456,
    theme: THEMES[0],
    structures,
    colliders: structures.flatMap((structure) => structure.colliders),
    spawn: { x: 0, z: 0 },
    enemySpawnCandidates: [
      { x: 20, z: -20 },
      { x: -12, z: 8 },
    ],
    chestSpots: [{ x: 4, z: 6, inside: true }],
    keyLocations: [
      { id: 'plaza', x: 0, z: 0 },
      { id: 'north-road', x: 0, z: -40 },
    ],
    environment: { barrels: [barrel], crates: [crate] },
    occupancy,
    ...overrides,
  }
}

function createGenerator(
  produce: () => WorldGeneration = () => createGeneration(),
) {
  const calls: { seedInput: unknown; options?: GenerateOptions }[] = []
  return {
    calls,
    generate(seedInput: unknown, options?: GenerateOptions) {
      calls.push({ seedInput, options })
      return produce()
    },
  }
}

function createGeneratedWorld() {
  const generator = createGenerator()
  const world = new World({ generator })
  world.regenerate('ROYAUME')
  return { world, generator }
}

describe('World', () => {
  describe('initial state', () => {
    it('starts empty, not generated and not disposed', () => {
      const world = new World()

      expect(world.isGenerated).toBe(false)
      expect(world.isDisposed).toBe(false)
      expect(world.seedStr).toBe('')
      expect(world.seed).toBe(0)
      expect(world.theme).toBeNull()
      expect(world.structures).toEqual([])
      expect(world.buildings).toEqual([])
      expect(world.props).toEqual([])
      expect(world.colliders).toEqual([])
      expect(world.colliderCount).toBe(0)
      expect(world.spawn).toEqual({ x: 0, z: 0 })
      expect(world.enemySpawnCandidates).toEqual([])
      expect(world.chestSpots).toEqual([])
      expect(world.keyLocations).toEqual([])
      expect(world.environmentKinds).toEqual([])
      expect(world.occupancy).toBeNull()
      expect(world.getStructure('building-1')).toBeNull()
      expect(world.getStructuresByDefinition('house')).toEqual([])
      expect(world.getEnvironment('barrels')).toEqual([])
      expect(world.getKeyLocation('plaza')).toBeNull()
    })

    it('rejects a generator without a generate() method', () => {
      // @ts-expect-error deliberately invalid generator
      expect(() => new World({ generator: {} })).toThrow(TypeError)
      // @ts-expect-error deliberately invalid generator
      expect(() => new World({ generator: 'generator' })).toThrow(TypeError)
    })

    it('requires a generator to regenerate', () => {
      const world = new World()

      expect(() => world.regenerate('ROYAUME')).toThrow(/requires a generator/)
      expect(world.isGenerated).toBe(false)
    })
  })

  describe('regenerate', () => {
    it('adopts the generation output and forwards the seed and options', () => {
      const generator = createGenerator()
      const world = new World({ generator })

      // @ts-expect-error an unknown option, to check it is forwarded untouched
      const returned = world.regenerate('royaume', { density: 2 })

      expect(returned).toBe(world)
      expect(generator.calls).toEqual([
        { seedInput: 'royaume', options: { density: 2 } },
      ])
      expect(world.isGenerated).toBe(true)
      expect(world.seedStr).toBe('ROYAUME')
      expect(world.seed).toBe(123456)
      expect(world.theme).toBe(THEMES[0])
    })

    it('partitions structures into buildings and props and indexes them', () => {
      const { world } = createGeneratedWorld()

      expect(world.structures.map((entry) => entry.id)).toEqual([
        'building-1',
        'building-2',
        'prop-1',
        'prop-2',
      ])
      expect(world.buildings.map((entry) => entry.id)).toEqual([
        'building-1',
        'building-2',
      ])
      expect(world.props.map((entry) => entry.id)).toEqual(['prop-1', 'prop-2'])
      expect(world.getStructure('building-2')?.definitionId).toBe('bunker')
      expect(world.getStructure('prop-2')?.category).toBe('prop')
      expect(world.getStructure('missing')).toBeNull()
      expect(
        world.getStructuresByDefinition('house').map((entry) => entry.id),
      ).toEqual(['building-1'])
      expect(world.getStructuresByDefinition('unknown')).toEqual([])
    })

    it('exposes the spawn data, environment objects and occupancy grid', () => {
      const { world } = createGeneratedWorld()

      expect(world.spawn).toEqual({ x: 0, z: 0 })
      expect(world.enemySpawnCandidates).toEqual([
        { x: 20, z: -20 },
        { x: -12, z: 8 },
      ])
      expect(world.chestSpots).toEqual([{ x: 4, z: 6, inside: true }])
      expect(world.keyLocations).toEqual([
        { id: 'plaza', x: 0, z: 0 },
        { id: 'north-road', x: 0, z: -40 },
      ])
      expect(world.getKeyLocation('north-road')).toEqual({
        id: 'north-road',
        x: 0,
        z: -40,
      })
      expect(world.getKeyLocation('missing')).toBeNull()
      expect(world.environmentKinds).toEqual(['barrels', 'crates'])
      expect(world.getEnvironment('barrels').map((entry) => entry.id)).toEqual([
        'prop-1',
      ])
      expect(world.getEnvironment('crates').map((entry) => entry.id)).toEqual([
        'prop-2',
      ])
      expect(world.getEnvironment('lamps')).toEqual([])
      expect(world.occupancy).toBeInstanceOf(Int8Array)
      expect(world.occupancy!.length).toBe(MAP_SIZE * MAP_SIZE)
      expect(world.occupancy![MAP_SIZE * 10 + 10]).toBe(1)
      expect(world.colliderCount).toBe(5)
    })

    it('accepts a generation without optional collections', () => {
      const generator = createGenerator(() => {
        const generation = createGeneration()
        delete generation.enemySpawnCandidates
        delete generation.chestSpots
        delete generation.keyLocations
        delete generation.environment
        delete generation.occupancy
        return generation
      })
      const world = new World({ generator })

      world.regenerate('ROYAUME')

      expect(world.enemySpawnCandidates).toEqual([])
      expect(world.chestSpots).toEqual([])
      expect(world.keyLocations).toEqual([])
      expect(world.environmentKinds).toEqual([])
      expect(world.occupancy).toBeNull()
    })

    it('freezes every read-only collection and point it exposes', () => {
      const { world } = createGeneratedWorld()

      expect(Object.isFrozen(world.structures)).toBe(true)
      expect(Object.isFrozen(world.buildings)).toBe(true)
      expect(Object.isFrozen(world.props)).toBe(true)
      expect(Object.isFrozen(world.spawn)).toBe(true)
      expect(Object.isFrozen(world.enemySpawnCandidates)).toBe(true)
      expect(Object.isFrozen(world.enemySpawnCandidates[0])).toBe(true)
      expect(Object.isFrozen(world.chestSpots)).toBe(true)
      expect(Object.isFrozen(world.chestSpots[0])).toBe(true)
      expect(Object.isFrozen(world.keyLocations)).toBe(true)
      expect(Object.isFrozen(world.keyLocations[0])).toBe(true)
      expect(Object.isFrozen(world.getEnvironment('barrels'))).toBe(true)
      expect(Object.isFrozen(world.getStructuresByDefinition('house'))).toBe(
        true,
      )
      // @ts-expect-error deliberately writing to a read-only view
      expect(() => world.structures.push({})).toThrow(TypeError)
      expect(() => {
        // @ts-expect-error deliberately writing to a frozen point
        world.spawn.x = 12
      }).toThrow(TypeError)
      expect(() => {
        // @ts-expect-error deliberately writing to a frozen point
        world.chestSpots[0].x = 12
      }).toThrow(TypeError)
    })
  })

  describe('generation validation', () => {
    // Every entry breaks the generation contract on purpose.
    const invalidGenerations: [
      string,
      (generation: WorldGeneration) => unknown,
      RegExp,
    ][] = [
      ['a non-object output', () => null, /must return an object/],
      [
        'an empty seed string',
        (generation) => ({ ...generation, seedStr: '' }),
        /seedStr/,
      ],
      [
        'a non-integer seed',
        (generation) => ({ ...generation, seed: 1.5 }),
        /seed/,
      ],
      [
        'a negative seed',
        (generation) => ({ ...generation, seed: -1 }),
        /seed/,
      ],
      [
        'a seed outside the 32-bit range',
        (generation) => ({ ...generation, seed: 0x100000000 }),
        /seed/,
      ],
      [
        'a theme without id',
        (generation) => ({ ...generation, theme: {} }),
        /theme/,
      ],
      [
        'missing structures',
        (generation) => ({ ...generation, structures: null }),
        /structures/,
      ],
      [
        'missing colliders',
        (generation) => ({ ...generation, colliders: undefined }),
        /colliders/,
      ],
      [
        'a duplicate collider',
        (generation) => ({
          ...generation,
          colliders: [...generation.colliders, generation.colliders[0]],
        }),
        /duplicates/,
      ],
      [
        'a non-object collider',
        (generation) => ({
          ...generation,
          colliders: [...generation.colliders, 'wall'],
        }),
        /colliders must be objects/,
      ],
      [
        'a structure without id',
        (generation) => {
          Object.assign(generation.structures[0], { id: '' })
          return generation
        },
        /Structure id/,
      ],
      [
        'a structure without definitionId',
        (generation) => {
          Object.assign(generation.structures[0], { definitionId: '' })
          return generation
        },
        /definitionId/,
      ],
      [
        'a structure with an unknown category',
        (generation) => {
          Object.assign(generation.structures[0], { category: 'npc' })
          return generation
        },
        /unknown category/,
      ],
      [
        'a structure without colliders',
        (generation) => {
          Object.assign(generation.structures[0], { colliders: null })
          return generation
        },
        /colliders array/,
      ],
      [
        'a structure without dispose()',
        (generation) => {
          Object.assign(generation.structures[0], { dispose: null })
          return generation
        },
        /dispose\(\)/,
      ],
      [
        'a structure collider missing from the flat collection',
        (generation) => {
          Object.assign(generation.structures[0], {
            colliders: [
              ...generation.structures[0].colliders,
              createCollider('orphan'),
            ],
          })
          return generation
        },
        /missing from the flat collider collection/,
      ],
      [
        'a duplicate structure id',
        (generation) => {
          Object.assign(generation.structures[1], {
            id: generation.structures[0].id,
          })
          return generation
        },
        /Duplicate structure instance id/,
      ],
      [
        'an invalid spawn point',
        (generation) => ({ ...generation, spawn: { x: Number.NaN, z: 0 } }),
        /spawn/,
      ],
      [
        'non-array enemy spawn candidates',
        (generation) => ({ ...generation, enemySpawnCandidates: 'near' }),
        /enemySpawnCandidates/,
      ],
      [
        'an invalid enemy spawn candidate',
        (generation) => ({
          ...generation,
          enemySpawnCandidates: [{ x: 1 }],
        }),
        /enemySpawnCandidates #0/,
      ],
      [
        'a chest spot with a non-boolean inside flag',
        (generation) => ({
          ...generation,
          chestSpots: [{ x: 1, z: 2, inside: 'yes' }],
        }),
        /inside flag/,
      ],
      [
        'duplicate key location ids',
        (generation) => ({
          ...generation,
          keyLocations: [
            { id: 'plaza', x: 0, z: 0 },
            { id: 'plaza', x: 1, z: 1 },
          ],
        }),
        /Duplicate key location id/,
      ],
      [
        'an environment that is not a map',
        (generation) => ({ ...generation, environment: [] }),
        /environment/,
      ],
      [
        'an environment kind that is not an array',
        (generation) => ({ ...generation, environment: { barrels: 'many' } }),
        /Environment "barrels"/,
      ],
      [
        'an environment object unknown to the world',
        (generation) => ({
          ...generation,
          environment: { barrels: [{ ...generation.structures[2] }] },
        }),
        /unknown to the world/,
      ],
      [
        'a wrong occupancy type',
        (generation) => ({
          ...generation,
          occupancy: new Float32Array(MAP_SIZE * MAP_SIZE),
        }),
        /occupancy/,
      ],
      [
        'a wrong occupancy length',
        (generation) => ({ ...generation, occupancy: new Int8Array(4) }),
        /occupancy/,
      ],
    ]

    for (const [label, mutate, message] of invalidGenerations) {
      it(`rejects ${label}`, () => {
        const generator = createGenerator(
          // Invalid on purpose.
          () => mutate(createGeneration()) as WorldGeneration,
        )
        const world = new World({ generator })

        expect(() => world.regenerate('ROYAUME')).toThrow(message)
        expect(world.isGenerated).toBe(false)
        expect(world.structures).toEqual([])
        expect(world.colliders).toEqual([])
      })
    }
  })

  describe('lifecycle', () => {
    it('keeps the previous world intact when the generator throws', () => {
      let calls = 0
      const generator = createGenerator(() => {
        calls += 1
        if (calls === 2) throw new Error('boom')
        return createGeneration()
      })
      const world = new World({ generator })
      world.regenerate('FIRST')
      const structures = world.structures
      const colliders = world.colliders

      expect(() => world.regenerate('SECOND')).toThrow('boom')

      expect(world.structures).toBe(structures)
      expect(world.colliders).toBe(colliders)
      expect(world.seedStr).toBe('ROYAUME')
      expect(
        (structures as FakeStructure[]).every(
          (entry) => entry.disposeCalls === 0,
        ),
      ).toBe(true)
    })

    it('keeps the previous world intact when the new generation is invalid', () => {
      let calls = 0
      const generator = createGenerator(() => {
        calls += 1
        const generation = createGeneration()
        if (calls === 2) {
          // Invalid on purpose.
          Object.assign(generation.structures[0], { dispose: null })
        }
        return generation
      })
      const world = new World({ generator })
      world.regenerate('FIRST')
      const structures = world.structures

      expect(() => world.regenerate('SECOND')).toThrow(TypeError)

      expect(world.structures).toBe(structures)
      expect(
        (structures as FakeStructure[]).every(
          (entry) => entry.disposeCalls === 0,
        ),
      ).toBe(true)
      expect(world.isGenerated).toBe(true)
    })

    it('disposes previous structures and drops every stale reference on regeneration', () => {
      const generations: WorldGeneration[] = []
      const generator = createGenerator(() => {
        const generation = createGeneration({
          seedStr: `SEED-${generations.length}`,
          seed: 1000 + generations.length,
        })
        generations.push(generation)
        return generation
      })
      const world = new World({ generator })

      world.regenerate('FIRST')
      const first = generations[0]
      const firstColliders = first.colliders

      world.regenerate('SECOND')
      const second = generations[1]

      expect(
        (first.structures as FakeStructure[]).every(
          (entry) => entry.disposeCalls === 1,
        ),
      ).toBe(true)
      expect(
        (second.structures as FakeStructure[]).every(
          (entry) => entry.disposeCalls === 0,
        ),
      ).toBe(true)
      expect(world.structures).not.toBe(first.structures)
      for (const structure of first.structures) {
        expect(world.getStructure(structure.id)).not.toBe(structure)
      }
      for (const collider of firstColliders) {
        expect(world.colliders.includes(collider)).toBe(false)
      }
      expect(world.colliderCount).toBe(second.colliders.length)
      expect(world.getEnvironment('barrels')[0]).toBe(second.structures[2])
      expect(world.seedStr).toBe('SEED-1')
      expect(world.seed).toBe(1001)
    })

    it('replaces and clears world-owned colliders on regenerate and dispose', () => {
      const owned: Collider[] = []
      const generator = createGenerator(() => {
        const structure = createStructure({ id: `house-${owned.length}` })
        const worldOwned = createCollider('border')
        worldOwned.kind = 'border'
        worldOwned.structureId = null
        owned.push(worldOwned)
        return createGeneration({
          structures: [structure],
          colliders: [worldOwned, ...structure.colliders],
          environment: {},
        })
      })
      const world = new World({ generator })

      world.regenerate('FIRST')
      expect(world.colliders).toEqual([
        owned[0],
        ...world.structures[0].colliders,
      ])

      world.regenerate('SECOND')
      expect(world.colliders.includes(owned[0])).toBe(false)
      expect(world.colliders.includes(owned[1])).toBe(true)

      world.dispose()
      expect(world.colliders).toEqual([])
      expect(world.colliderCount).toBe(0)
    })

    it('disposes every structure once and clears the state', () => {
      const { world } = createGeneratedWorld()
      const structures = world.structures

      world.dispose()

      expect(world.isDisposed).toBe(true)
      expect(world.isGenerated).toBe(false)
      expect(
        (structures as FakeStructure[]).every(
          (entry) => entry.disposeCalls === 1,
        ),
      ).toBe(true)
      expect(world.structures).toEqual([])
      expect(world.buildings).toEqual([])
      expect(world.props).toEqual([])
      expect(world.colliders).toEqual([])
      expect(world.colliderCount).toBe(0)
      expect(world.seedStr).toBe('')
      expect(world.seed).toBe(0)
      expect(world.theme).toBeNull()
      expect(world.occupancy).toBeNull()
      expect(world.spawn).toEqual({ x: 0, z: 0 })
      expect(world.getStructure('building-1')).toBeNull()
      expect(world.getEnvironment('barrels')).toEqual([])
      expect(world.getKeyLocation('plaza')).toBeNull()
    })

    it('is idempotent to dispose', () => {
      const { world } = createGeneratedWorld()
      const structures = world.structures

      world.dispose()
      expect(() => world.dispose()).not.toThrow()
      expect(
        (structures as FakeStructure[]).every(
          (entry) => entry.disposeCalls === 1,
        ),
      ).toBe(true)
    })

    it('is inert after dispose: queries return empty results and mutations throw', () => {
      const { world } = createGeneratedWorld()
      const structure = world.structures[0]
      const collider = world.colliders[0]
      world.dispose()

      expect(world.getStructuresByDefinition('house')).toEqual([])
      expect(world.environmentKinds).toEqual([])
      expect(world.addCollider(createCollider('late'))).toBe(false)
      expect(world.removeCollider(collider)).toBe(false)
      expect(world.removeStructure(structure)).toBe(false)
      expect(() => world.regenerate('ROYAUME')).toThrow(/disposed world/)
    })
  })

  describe('collider collection', () => {
    it('registers a collider and ignores duplicates', () => {
      const { world } = createGeneratedWorld()
      const collider = createCollider('runtime')
      const count = world.colliderCount

      expect(world.addCollider(collider)).toBe(true)
      expect(world.addCollider(collider)).toBe(false)
      expect(world.colliderCount).toBe(count + 1)
      expect(world.colliders.includes(collider)).toBe(true)
    })

    it('rejects non-object colliders', () => {
      const { world } = createGeneratedWorld()

      // @ts-expect-error deliberately invalid collider
      expect(() => world.addCollider(null)).toThrow(TypeError)
      // @ts-expect-error deliberately invalid collider
      expect(world.removeCollider('collider')).toBe(false)
    })

    it('removes a registered collider only once', () => {
      const { world } = createGeneratedWorld()
      const collider = world.colliders[0]
      const count = world.colliderCount

      expect(world.removeCollider(collider)).toBe(true)
      expect(world.removeCollider(collider)).toBe(false)
      expect(world.colliderCount).toBe(count - 1)
      expect(world.colliders.includes(collider)).toBe(false)
    })
  })

  describe('removeStructure', () => {
    it('never removes world-owned colliders that belong to no structure', () => {
      const house = createStructure({
        id: 'building-1',
        definitionId: 'house',
        colliderCount: 2,
      })
      const border = createCollider('border')
      border.kind = 'border'
      border.structureId = null
      const generator = createGenerator(() =>
        createGeneration({
          structures: [house],
          colliders: [border, ...house.colliders],
          environment: {},
        }),
      )
      const world = new World({ generator })
      world.regenerate('ROYAUME')
      expect(world.colliderCount).toBe(3)

      expect(world.removeStructure(house)).toBe(true)
      expect(world.colliders).toEqual([border])
      expect(world.colliderCount).toBe(1)
    })

    it('removes the structure, its colliders and every reference to it', () => {
      const { world } = createGeneratedWorld()
      const barrel = world.getStructure('prop-1') as FakeStructure
      const barrelColliders = barrel.colliders
      const count = world.colliderCount

      expect(world.removeStructure(barrel)).toBe(true)

      expect(barrel.disposeCalls).toBe(1)
      expect(world.removeStructure(barrel)).toBe(false)
      expect(world.structures.includes(barrel)).toBe(false)
      expect(world.props.includes(barrel)).toBe(false)
      expect(world.getStructure('prop-1')).toBeNull()
      expect(world.getStructuresByDefinition('barrel')).toEqual([])
      expect(world.getEnvironment('barrels')).toEqual([])
      expect(world.environmentKinds).toEqual(['crates'])
      expect(world.colliderCount).toBe(count - barrelColliders.length)
      for (const collider of barrelColliders) {
        expect(world.colliders.includes(collider)).toBe(false)
      }
      expect(world.getStructure('prop-2')).not.toBeNull()
    })

    it('keeps the remaining structures of a partially removed definition', () => {
      const house = createStructure({
        id: 'building-1',
        definitionId: 'house',
        colliderCount: 2,
      })
      const otherHouse = createStructure({
        id: 'building-2',
        definitionId: 'house',
      })
      const structures = [house, otherHouse]
      const generator = createGenerator(() =>
        createGeneration({
          structures,
          colliders: structures.flatMap((entry) => entry.colliders),
          environment: {},
        }),
      )
      const world = new World({ generator })
      world.regenerate('ROYAUME')

      world.removeStructure(house)

      expect(world.getStructuresByDefinition('house')).toEqual([otherHouse])
      expect(world.buildings).toEqual([otherHouse])
      expect(world.colliderCount).toBe(1)
      expect(house.disposeCalls).toBe(1)
    })

    it('ignores unknown, foreign or already disposed structures', () => {
      const first = createGeneratedWorld()
      const second = createGeneratedWorld()
      const foreign = second.world.structures[0]

      expect(first.world.removeStructure(foreign)).toBe(false)
      expect(
        first.world.removeStructure(createStructure({ id: 'ghost' })),
      ).toBe(false)
      // @ts-expect-error deliberately invalid structure
      expect(first.world.removeStructure(null)).toBe(false)
      expect((foreign as FakeStructure).disposeCalls).toBe(0)
      expect(second.world.structures[0]).toBe(foreign)
    })
  })

  describe('read-only exposure', () => {
    it('exposes colliders as a frozen snapshot instead of the internal array', () => {
      const { world } = createGeneratedWorld()
      const view = world.colliders

      expect(Object.isFrozen(view)).toBe(true)
      expect(world.colliders).toBe(view)
      // @ts-expect-error deliberately writing to a read-only view
      expect(() => view.push({})).toThrow(TypeError)

      const collider = createCollider('runtime')
      world.addCollider(collider)

      expect(world.colliders).not.toBe(view)
      expect(world.colliders).toContain(collider)
    })

    it('rebuilds the collider snapshot after a removal', () => {
      const { world } = createGeneratedWorld()
      const view = world.colliders
      const collider = world.colliders[0]

      world.removeCollider(collider)

      expect(world.colliders).not.toBe(view)
      expect(world.colliders).not.toContain(collider)
      expect(Object.isFrozen(world.colliders)).toBe(true)
    })

    it('returns a defensive copy of the occupancy grid', () => {
      const { world } = createGeneratedWorld()
      const occupancy = world.occupancy
      const cell = MAP_SIZE * 10 + 10

      expect(occupancy).toBeInstanceOf(Int8Array)
      expect(world.occupancy).not.toBe(occupancy)

      occupancy![cell] = 3

      expect(world.occupancy![cell]).toBe(1)
    })

    it('copies the generated occupancy grid so later generator writes do not leak', () => {
      const occupancy = new Int8Array(MAP_SIZE * MAP_SIZE)
      occupancy[MAP_SIZE * 10 + 10] = 1
      const generator = createGenerator(() => createGeneration({ occupancy }))
      const world = new World({ generator })
      world.regenerate('ROYAUME')

      occupancy[MAP_SIZE * 10 + 10] = 2

      expect(world.occupancy![MAP_SIZE * 10 + 10]).toBe(1)
    })
  })

  describe('structure collider owner wiring', () => {
    function createBuildingConfig(overrides = {}) {
      return {
        id: 'building-1',
        definitionId: 'house',
        position: { x: -8, z: 6 },
        dimensions: { width: 10, height: 3.8, depth: 8 },
        colliders: [{ kind: 'wall', alive: true, solid: true }],
        openings: [
          { side: 'S', start: 2, end: 4.3, type: 'door', height: 2.45 },
        ],
        ...overrides,
      }
    }

    function createPropConfig(overrides = {}) {
      return {
        id: 'prop-1',
        definitionId: 'barrel',
        position: { x: 2, z: 3 },
        dimensions: { width: 1, height: 1.4, depth: 1 },
        colliders: [{ kind: 'barrel', alive: true, solid: true }],
        collision: { solid: true, kind: 'barrel' },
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
      }
    }

    function createWorldWithStructures() {
      const building = new Building(createBuildingConfig())
      const prop = new Prop(createPropConfig())
      const structures = [building, prop]
      const generator = createGenerator(() =>
        createGeneration({
          structures,
          colliders: structures.flatMap((entry) => entry.colliders),
          environment: { barrels: [prop] },
        }),
      )
      const world = new World({ generator })
      world.regenerate('ROYAUME')
      return { world, building, prop }
    }

    it('attaches the world as collider owner of every adopted structure', () => {
      const { world, prop } = createWorldWithStructures()

      const added = Object.assign(createCollider('debris'), { kind: 'debris' })
      expect(prop.addCollider(added)).toBe(true)
      expect(world.colliders).toContain(added)
      expect(world.colliderCount).toBe(3)

      expect(prop.removeCollider(added)).toBe(true)
      expect(world.colliders).not.toContain(added)
      expect(world.colliderCount).toBe(2)
    })

    it('keeps the flat collection in sync when a structure replaces its colliders', () => {
      const { world, prop } = createWorldWithStructures()
      const [previous] = prop.colliders
      const replacement = Object.assign(createCollider('barrel'), {
        kind: 'barrel',
      })

      prop.replaceColliders([replacement])

      expect(world.colliders).toContain(replacement)
      expect(world.colliders).not.toContain(previous)
      expect(world.colliderCount).toBe(2)
    })

    it('keeps a destroyed structure in the world and drops its colliders', () => {
      const { world, prop } = createWorldWithStructures()
      const [collider] = prop.colliders

      expect(prop.applyDamage(26)).toBe(true)

      expect(collider.alive).toBe(false)
      expect(collider.solid).toBe(false)
      expect(world.colliders).not.toContain(collider)
      expect(world.colliderCount).toBe(1)

      // Destroyed is not disposed: the ruin stays in the world.
      expect(prop.isDestroyed).toBe(true)
      expect(prop.isDisposed).toBe(false)
      expect(world.structures).toContain(prop)
      expect(world.props).toContain(prop)
      expect(world.getStructure(prop.id)).toBe(prop)
      expect(world.getEnvironment('barrels')).toEqual([prop])

      // Its colliders left the collection and the world is no longer wired to it.
      expect(world.removeStructure(prop)).toBe(true)
      expect(world.getStructure(prop.id)).toBeNull()
      expect(world.colliderCount).toBe(1)
    })

    it('never lets a destroyed structure touch the collider collection again', () => {
      const { world, prop } = createWorldWithStructures()
      prop.destroy()

      expect(world.colliderCount).toBe(1)
      expect(() => prop.addCollider(createCollider('debris'))).toThrow(
        /destroyed structure/,
      )
      expect(() => prop.replaceColliders([])).toThrow(/destroyed structure/)
      expect(world.colliderCount).toBe(1)
    })

    it('detaches and disposes the structures it removes', () => {
      const { world, prop } = createWorldWithStructures()
      const [collider] = prop.colliders

      expect(world.removeStructure(prop)).toBe(true)

      expect(prop.isDisposed).toBe(true)
      expect(prop.colliders).toEqual([])
      expect(world.colliders).not.toContain(collider)
      expect(world.colliderCount).toBe(1)
      expect(() => prop.addCollider(createCollider('late'))).toThrow(
        /disposed structure/,
      )
    })

    it('disposes previous structures and their colliders on regeneration', () => {
      let generation = 0
      const generations: [Building, Prop][] = []
      const generator = createGenerator(() => {
        generation += 1
        const building = new Building(
          createBuildingConfig({ id: `building-${generation}` }),
        )
        const prop = new Prop(createPropConfig({ id: `prop-${generation}` }))
        const structures: [Building, Prop] = [building, prop]
        generations.push(structures)
        return createGeneration({
          seedStr: `SEED-${generation}`,
          seed: 1000 + generation,
          structures,
          colliders: structures.flatMap((entry) => entry.colliders),
          environment: {},
        })
      })
      const world = new World({ generator })
      world.regenerate('FIRST')
      const [firstBuilding, firstProp] = generations[0]

      world.regenerate('SECOND')

      expect(firstBuilding.isDisposed).toBe(true)
      expect(firstProp.isDisposed).toBe(true)
      expect(firstProp.colliders).toEqual([])
      expect(world.colliders).toHaveLength(2)
      expect(generations[1].every((entry) => !entry.isDisposed)).toBe(true)
      expect(generations[1].every((entry) => entry.isAlive)).toBe(true)
    })

    it('disposes and detaches every structure when the world is disposed', () => {
      const { world, building, prop } = createWorldWithStructures()

      world.dispose()

      expect(building.isDisposed).toBe(true)
      expect(prop.isDisposed).toBe(true)
      expect(prop.colliders).toEqual([])
      expect(world.colliders).toEqual([])
    })
  })

  describe('isolation', () => {
    it('keeps two worlds independent', () => {
      const first = createGeneratedWorld()
      const second = createGeneratedWorld()

      first.world.removeStructure(first.world.structures[0])
      first.world.dispose()

      expect(second.world.isGenerated).toBe(true)
      expect(second.world.isDisposed).toBe(false)
      expect(second.world.structures).toHaveLength(4)
      expect(
        (second.world.structures as FakeStructure[]).every(
          (entry) => entry.disposeCalls === 0,
        ),
      ).toBe(true)
    })
  })

  describe('domain constraints', () => {
    const worldSource = readFileSync(
      fileURLToPath(new URL('./world.ts', import.meta.url)),
      'utf8',
    )
    const constantsSource = readFileSync(
      fileURLToPath(new URL('./world-constants.ts', import.meta.url)),
      'utf8',
    )

    it('never uses Math.random()', () => {
      expect(worldSource).not.toMatch(/Math\.random\s*\(/)
      expect(constantsSource).not.toMatch(/Math\.random\s*\(/)
    })

    it('never depends on Three.js, the DOM or timers', () => {
      for (const source of [worldSource, constantsSource]) {
        expect(source).not.toMatch(/from\s+['"]three['"]/)
        expect(source).not.toMatch(/\b(document|window)\./)
        expect(source).not.toMatch(
          /\b(setTimeout|setInterval|requestAnimationFrame)\s*\(/,
        )
      }
    })
  })
})
