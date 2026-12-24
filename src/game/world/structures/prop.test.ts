import { describe, expect, it } from 'vitest'

import { STRUCTURE_CATEGORIES } from '../world-constants.ts'
import { Prop } from './prop.ts'

function createConfig(overrides: object = {}) {
  return {
    id: 'prop-1',
    definitionId: 'barrel',
    position: { x: 3, z: 5 },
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
  }
}

function createProp(overrides: object = {}) {
  return new Prop(createConfig(overrides))
}

describe('Prop', () => {
  it('is a prop structure exposing the shared structure contract', () => {
    const prop = createProp()

    expect(prop).toBeInstanceOf(Prop)
    expect(prop.category).toBe(STRUCTURE_CATEGORIES.PROP)
    expect(prop.definitionId).toBe('barrel')
    expect(prop.type).toBe('barrel')
    expect(prop.position).toEqual({ x: 3, y: 0, z: 5 })
    expect(prop.dimensions).toEqual({ width: 1, height: 1.4, depth: 1 })
    expect(prop.isAlive).toBe(true)
  })

  it('exposes the prop metadata and the integrity runtime state', () => {
    const prop = createProp()

    expect(prop.collision).toEqual({ solid: true, kind: 'barrel', map: true })
    expect(prop.interaction).toEqual({ usable: false })
    expect(prop.destructibility).toEqual({
      destructible: true,
      maxHp: 26,
      score: 15,
    })
    expect(prop.explosive).toBe(true)
    expect(prop.explosion).toEqual({
      radius: 4.2,
      enemyDamage: 100,
      playerDamage: 34,
      structureDamage: 75,
    })
    expect(prop.environmentKind).toBe('barrel')
    expect(prop.hp).toBe(26)
    expect(prop.maxHp).toBe(26)
    expect(prop.state).toEqual({
      alive: true,
      destroyed: false,
      damageTaken: 0,
      hp: 26,
    })
    expect(Object.isFrozen(prop.state)).toBe(true)
  })

  it('applies the prop configuration defaults', () => {
    const prop = createProp({
      collision: undefined,
      interaction: undefined,
      destructibility: undefined,
      explosive: undefined,
      explosion: undefined,
      environmentKind: undefined,
    })

    expect(prop.collision).toEqual({ solid: true, kind: 'prop', map: true })
    expect(prop.interaction).toEqual({})
    expect(prop.destructibility).toEqual({
      destructible: false,
      maxHp: 0,
      score: 0,
    })
    expect(prop.explosive).toBe(false)
    expect(prop.explosion).toBeNull()
    expect(prop.environmentKind).toBeNull()
    expect(prop.hp).toBe(0)
    expect(prop.maxHp).toBe(0)
  })

  it('defaults omitted explosion damages to zero', () => {
    const prop = createProp({ explosion: { radius: 2 } })

    expect(prop.explosion).toEqual({
      radius: 2,
      enemyDamage: 0,
      playerDamage: 0,
      structureDamage: 0,
    })
  })

  it('exposes frozen, deeply cloned metadata records', () => {
    const config = createConfig()
    const prop = new Prop(config)

    for (const value of [
      prop.collision,
      prop.interaction,
      prop.destructibility,
      prop.explosion,
    ]) {
      expect(Object.isFrozen(value)).toBe(true)
    }
    expect(prop.collision).not.toBe(config.collision)
    expect(prop.interaction).not.toBe(config.interaction)
    expect(prop.destructibility).not.toBe(config.destructibility)
    expect(prop.explosion).not.toBe(config.explosion)
    expect(Object.isFrozen(config.collision)).toBe(false)
    expect(() => {
      // @ts-expect-error deliberate write to a read-only view
      prop.collision.solid = false
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error deliberate write to a read-only view
      prop.explosion!.radius = 100
    }).toThrow(TypeError)
  })

  describe('validation', () => {
    const invalidConfigs: [string, object, RegExp][] = [
      [
        'a non-object collision config',
        { collision: 'solid' },
        /collision must be a plain object/,
      ],
      [
        'a non-boolean collision solid flag',
        { collision: { solid: 'yes' } },
        /solid must be a boolean/,
      ],
      [
        'an empty collision kind',
        { collision: { kind: '' } },
        /kind must be a non-empty string/,
      ],
      [
        'a non-object interaction record',
        { interaction: [] },
        /interaction must be a plain object/,
      ],
      [
        'a non-boolean destructible flag',
        { destructibility: { destructible: 'yes' } },
        /destructible must be a boolean/,
      ],
      [
        'a negative maxHp',
        { destructibility: { destructible: false, maxHp: -1 } },
        /maxHp must be greater than or equal to 0/,
      ],
      [
        'a destructible prop without integrity',
        { destructibility: { destructible: true, maxHp: 0 } },
        /destructible props must define a positive maxHp/,
      ],
      [
        'a negative score',
        { destructibility: { destructible: false, score: -2 } },
        /score must be greater than or equal to 0/,
      ],
      [
        'a non-boolean explosive flag',
        { explosive: 'yes' },
        /explosive must be a boolean/,
      ],
      [
        'an explosion on a non-explosive prop',
        { explosive: false, explosion: { radius: 2 } },
        /cannot be defined when the prop is not explosive/,
      ],
      [
        'an explosion without radius',
        { explosion: {} },
        /radius must be a finite number/,
      ],
      [
        'an explosion with a non-positive radius',
        { explosion: { radius: 0 } },
        /radius must be greater than 0/,
      ],
      [
        'an explosion with a negative damage',
        { explosion: { radius: 2, enemyDamage: -5 } },
        /enemyDamage must be greater than or equal to 0/,
      ],
      [
        'an empty environment kind',
        { environmentKind: '' },
        /environmentKind must be a non-empty string/,
      ],
    ]

    it.each(invalidConfigs)('rejects %s', (_label, overrides, message) => {
      expect(() => createProp(overrides)).toThrow(message)
    })
  })

  describe('destruction hook', () => {
    it('consumes integrity and destroys the prop when it reaches zero', () => {
      const prop = createProp()

      expect(prop.applyDamage(10)).toBe(false)
      expect(prop.hp).toBe(16)
      expect(prop.isDestroyed).toBe(false)

      expect(prop.applyDamage(16)).toBe(true)
      expect(prop.hp).toBe(0)
      expect(prop.isDestroyed).toBe(true)
      expect(prop.state).toEqual({
        alive: false,
        destroyed: true,
        damageTaken: 26,
        hp: 0,
      })
      for (const collider of prop.colliders) {
        expect(collider.alive).toBe(false)
        expect(collider.solid).toBe(false)
      }
    })

    it('clamps integrity at zero on overkill and ignores later damage', () => {
      const prop = createProp()

      expect(prop.applyDamage(100)).toBe(true)
      expect(prop.hp).toBe(0)
      expect(prop.applyDamage(5)).toBe(false)
      expect(prop.hp).toBe(0)
      expect(prop.damageTaken).toBe(100)
    })

    it('lets indestructible props ignore damage without being destroyed', () => {
      const rock = createProp({
        definitionId: 'rock',
        destructibility: undefined,
        explosive: false,
        explosion: undefined,
        environmentKind: undefined,
      })

      expect(rock.applyDamage(50)).toBe(false)
      expect(rock.hp).toBe(0)
      expect(rock.isDestroyed).toBe(false)
      expect(rock.isAlive).toBe(true)
      expect(rock.damageTaken).toBe(50)
      expect(rock.colliders[0].alive).toBe(true)
    })

    it('can be destroyed explicitly without going through damage', () => {
      const prop = createProp()

      expect(prop.destroy()).toBe(true)
      expect(prop.isDestroyed).toBe(true)
      expect(prop.hp).toBe(26)
    })
  })

  describe('instance independence', () => {
    it('never shares integrity or metadata between instances built from the same config', () => {
      const config = createConfig()
      const first = new Prop(config)
      const second = new Prop(config)

      first.applyDamage(26)

      expect(first.isDestroyed).toBe(true)
      expect(first.hp).toBe(0)
      expect(second.isDestroyed).toBe(false)
      expect(second.hp).toBe(26)
      expect(second.damageTaken).toBe(0)
      expect(second.colliders[0].alive).toBe(true)
      expect(second.collision).not.toBe(first.collision)
      expect(second.explosion).not.toBe(first.explosion)
    })
  })

  describe('disposal', () => {
    it('disposes idempotently and releases its colliders', () => {
      const prop = createProp()
      const [collider] = prop.colliders

      prop.dispose()
      expect(() => prop.dispose()).not.toThrow()

      expect(prop.isDisposed).toBe(true)
      expect(prop.colliders).toEqual([])
      expect(collider.alive).toBe(false)
      expect(collider.solid).toBe(false)
      expect(() => prop.applyDamage(1)).toThrow(/disposed structure/)
    })
  })
})
