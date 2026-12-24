import { describe, expect, it } from 'vitest'

import { STRUCTURE_CATEGORIES } from '../world-constants.ts'
import { createLegacyStructureRegistry } from './legacy-buildings.ts'
import { LEGACY_PROP_DEFINITIONS } from './legacy-props.ts'
import { Prop } from './prop.ts'

const LEGACY_IDS = [
  'container',
  'rock',
  'tree',
  'palisade',
  'barrel',
  'crate',
  'lamp',
]

/** Legacy collider box (w × h × d) and collision flags of each prop. */
const EXPECTED = {
  container: {
    dimensions: [5.6, 2.6, 2.5],
    collision: { solid: true, kind: 'prop', map: true },
    destructible: false,
    maxHp: 0,
    score: 0,
    explosive: false,
    environmentKind: null,
    steps: [['free-spot', 1]],
  },
  rock: {
    dimensions: [1.7, 1.2, 1.7],
    collision: { solid: true, kind: 'prop', map: false },
    destructible: false,
    maxHp: 0,
    score: 0,
    explosive: false,
    environmentKind: null,
    steps: [['free-spot', 2]],
  },
  tree: {
    dimensions: [0.9, 4.2, 0.9],
    collision: { solid: true, kind: 'prop', map: false },
    destructible: false,
    maxHp: 0,
    score: 0,
    explosive: false,
    environmentKind: null,
    steps: [['free-spot', 3]],
  },
  palisade: {
    dimensions: [3.2, 2.3, 0.45],
    collision: { solid: true, kind: 'weak', map: true },
    destructible: true,
    maxHp: 70,
    score: 20,
    explosive: false,
    environmentKind: null,
    steps: [['rows', 4]],
  },
  barrel: {
    dimensions: [1, 1.4, 1],
    collision: { solid: true, kind: 'barrel', map: false },
    destructible: true,
    maxHp: 26,
    score: 15,
    explosive: true,
    environmentKind: 'barrel',
    steps: [['free-spot', 5]],
  },
  crate: {
    dimensions: [1.4, 1.4, 1.4],
    collision: { solid: true, kind: 'crate', map: false },
    destructible: true,
    maxHp: 42,
    score: 25,
    explosive: false,
    environmentKind: 'crate',
    steps: [
      ['free-spot', 6],
      ['attached', 8],
    ],
  },
  lamp: {
    dimensions: [0.44, 4.8, 0.44],
    collision: { solid: true, kind: 'prop', map: false },
    destructible: false,
    maxHp: 0,
    score: 0,
    explosive: false,
    environmentKind: 'lamp',
    steps: [
      ['road-line', 7],
      ['ring', 9],
    ],
  },
}

describe('legacy prop definitions', () => {
  it('declares the seven legacy accessory props in legacy accessory order', () => {
    expect(LEGACY_PROP_DEFINITIONS.map((entry) => entry.id)).toEqual(LEGACY_IDS)
    for (const definition of LEGACY_PROP_DEFINITIONS) {
      expect(definition.category).toBe(STRUCTURE_CATEGORIES.PROP)
      expect(definition.generation.weight).toBe(1)
      expect(definition.generation.themes).toBeNull()
      // No render asset is registered yet: no visual asset id on the props.
      // @ts-expect-error deliberately invalid input
      expect(definition.visual).toBeUndefined()
    }
  })

  it('reproduces the legacy collider box, collision flags and metadata', () => {
    for (const definition of LEGACY_PROP_DEFINITIONS) {
      const expected = EXPECTED[definition.id as keyof typeof EXPECTED]
      expect([
        definition.dimensions.width,
        definition.dimensions.height,
        definition.dimensions.depth,
      ]).toEqual(expected.dimensions)
      expect(definition.collision).toEqual(expected.collision)

      const destructibility = definition.destructibility ?? {
        destructible: false,
        maxHp: 0,
        score: 0,
      }
      expect(destructibility).toEqual({
        destructible: expected.destructible,
        maxHp: expected.maxHp,
        score: expected.score,
      })
      expect(definition.explosive === true).toBe(expected.explosive)
      expect(definition.environmentKind ?? null).toBe(expected.environmentKind)
      expect(definition.metadata.legacyKind).toBe(definition.id)
    }
  })

  it('reproduces the legacy barrel blast', () => {
    const barrel = LEGACY_PROP_DEFINITIONS.find(
      (entry) => entry.id === 'barrel',
    )
    expect(barrel!.explosion).toEqual({
      radius: 4.2,
      enemyDamage: 100,
      playerDamage: 34,
      structureDamage: 75,
    })
  })

  it('declares the legacy accessory steps with their legacy order', () => {
    for (const definition of LEGACY_PROP_DEFINITIONS) {
      const steps = definition.generation.placement.steps.map((step) => [
        step.pattern,
        step.order,
      ])
      expect(steps).toEqual(
        EXPECTED[definition.id as keyof typeof EXPECTED].steps,
      )
    }
  })

  it('gives every legacy accessory step a unique legacy order', () => {
    const orders = LEGACY_PROP_DEFINITIONS.flatMap((definition) =>
      definition.generation.placement.steps.map((step) => step.order),
    )
    expect(orders.slice().sort((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9,
    ])
  })

  it('keeps the legacy re-rolled loops of rocks, trees, barrels and crates', () => {
    // Legacy `for(i=0;i<rng.int(min,max);i++)`: the loop re-evaluates its
    // count on every test, so those four steps declare `rerollCount`.
    const reRolled = LEGACY_PROP_DEFINITIONS.flatMap((definition) =>
      definition.generation.placement.steps
        .filter((step) => 'rerollCount' in step && step.rerollCount === true)
        .map((step) => `${definition.id}:${step.order}`),
    )
    expect(reRolled).toEqual(['rock:2', 'tree:3', 'barrel:5', 'crate:6'])
  })

  it('instantiates every legacy prop definition as a Prop instance', () => {
    const registry = createLegacyStructureRegistry()

    for (const id of LEGACY_IDS) {
      expect(registry.has(id)).toBe(true)
      const prop = registry.create(id, {
        id: `${id}-test`,
        position: { x: 0, y: 0, z: 0 },
      }) as Prop
      expect(prop).toBeInstanceOf(Prop)
      expect(prop.category).toBe(STRUCTURE_CATEGORIES.PROP)
      expect(prop.definitionId).toBe(id)
      expect(prop.environmentKind ?? null).toBe(
        EXPECTED[id as keyof typeof EXPECTED].environmentKind,
      )
      expect(prop.explosive).toBe(
        EXPECTED[id as keyof typeof EXPECTED].explosive,
      )
      expect(prop.destructibility.destructible).toBe(
        EXPECTED[id as keyof typeof EXPECTED].destructible,
      )
      expect(prop.maxHp).toBe(EXPECTED[id as keyof typeof EXPECTED].maxHp)
    }
  })
})
