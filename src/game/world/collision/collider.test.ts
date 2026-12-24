import { describe, expect, it } from 'vitest'

import { Collider } from './collider.ts'

const BASE = Object.freeze({
  minx: 1,
  maxx: 3,
  miny: 0,
  maxy: 2,
  minz: -1,
  maxz: 1,
})

describe('Collider', () => {
  describe('construction', () => {
    it('stores the legacy AABB fields and the legacy defaults', () => {
      const collider = new Collider(BASE)
      expect(collider.toDescriptor()).toEqual({
        kind: 'wall',
        map: true,
        structureId: null,
        minx: 1,
        maxx: 3,
        miny: 0,
        maxy: 2,
        minz: -1,
        maxz: 1,
        alive: true,
        solid: true,
        destructible: false,
        explosive: false,
        hp: 0,
        maxhp: 0,
        score: 0,
      })
    })

    it('keeps the explicit legacy fields', () => {
      const collider = new Collider({
        ...BASE,
        kind: 'barrel',
        map: false,
        structureId: 'barrel-1',
        alive: false,
        solid: false,
        destructible: true,
        explosive: true,
        hp: 26,
        maxhp: 26,
        score: 15,
      })
      expect(collider.kind).toBe('barrel')
      expect(collider.map).toBe(false)
      expect(collider.structureId).toBe('barrel-1')
      expect(collider.alive).toBe(false)
      expect(collider.solid).toBe(false)
      expect(collider.destructible).toBe(true)
      expect(collider.explosive).toBe(true)
      expect(collider.hp).toBe(26)
      expect(collider.maxhp).toBe(26)
      expect(collider.score).toBe(15)
    })

    it('exposes width, height and depth derived from the bounds', () => {
      const collider = new Collider(BASE)
      expect(collider.width).toBe(2)
      expect(collider.height).toBe(2)
      expect(collider.depth).toBe(2)
    })

    it('rejects a non-object config', () => {
      for (const config of [null, undefined, 42, 'box', []]) {
        // @ts-expect-error deliberately invalid input
        expect(() => new Collider(config)).toThrow(TypeError)
      }
    })

    it('rejects non-finite or missing bounds', () => {
      // @ts-expect-error deliberately invalid input
      expect(() => new Collider({ ...BASE, minx: undefined })).toThrow(
        TypeError,
      )
      expect(() => new Collider({ ...BASE, maxx: Number.NaN })).toThrow(
        TypeError,
      )
      expect(() => new Collider({ ...BASE, miny: Infinity })).toThrow(TypeError)
      // @ts-expect-error deliberately invalid input
      expect(() => new Collider({ ...BASE, maxz: '1' })).toThrow(TypeError)
    })

    it('rejects inverted bounds', () => {
      expect(() => new Collider({ ...BASE, maxx: 0 })).toThrow(RangeError)
      expect(() => new Collider({ ...BASE, maxy: -2 })).toThrow(RangeError)
      expect(() => new Collider({ ...BASE, maxz: -2 })).toThrow(RangeError)
    })

    it('accepts flat boxes on every axis', () => {
      const collider = new Collider({
        ...BASE,
        miny: 2,
        maxy: 2,
        minz: 1,
        maxz: 1,
      })
      expect(collider.height).toBe(0)
      expect(collider.depth).toBe(0)
    })

    it('rejects invalid field values', () => {
      expect(() => new Collider({ ...BASE, kind: '' })).toThrow(TypeError)
      // @ts-expect-error deliberately invalid input
      expect(() => new Collider({ ...BASE, kind: 3 })).toThrow(TypeError)
      // @ts-expect-error deliberately invalid input
      expect(() => new Collider({ ...BASE, map: 1 })).toThrow(TypeError)
      // @ts-expect-error deliberately invalid input
      expect(() => new Collider({ ...BASE, alive: 'yes' })).toThrow(TypeError)
      // @ts-expect-error deliberately invalid input
      expect(() => new Collider({ ...BASE, solid: null })).toThrow(TypeError)
      // @ts-expect-error deliberately invalid input
      expect(() => new Collider({ ...BASE, structureId: 5 })).toThrow(TypeError)
      expect(() => new Collider({ ...BASE, structureId: '' })).toThrow(
        TypeError,
      )
      expect(() => new Collider({ ...BASE, hp: -1 })).toThrow(RangeError)
      expect(() => new Collider({ ...BASE, maxhp: -1 })).toThrow(RangeError)
      expect(() => new Collider({ ...BASE, score: -1 })).toThrow(RangeError)
      // @ts-expect-error deliberately invalid input
      expect(() => new Collider({ ...BASE, destructible: 0 })).toThrow(
        TypeError,
      )
      // @ts-expect-error deliberately invalid input
      expect(() => new Collider({ ...BASE, explosive: 0 })).toThrow(TypeError)
    })

    it('never shares state between two colliders built from one config', () => {
      const source = { ...BASE, kind: 'crate' }
      const first = new Collider(source)
      const second = new Collider(source)
      first.setAlive(false)
      first.hp = 10
      expect(second.alive).toBe(true)
      expect(second.hp).toBe(0)
      expect(source).toEqual({ ...BASE, kind: 'crate' })
    })
  })

  describe('fromBox', () => {
    it('builds the bounds from the legacy worldBox geometry', () => {
      const collider = Collider.fromBox({
        x: 4,
        y: 1,
        z: -2,
        width: 2,
        height: 3,
        depth: 4,
        kind: 'roof',
        map: false,
        structureId: 'house-1',
      })
      expect(collider.minx).toBe(3)
      expect(collider.maxx).toBe(5)
      expect(collider.miny).toBe(1)
      expect(collider.maxy).toBe(4)
      expect(collider.minz).toBe(-4)
      expect(collider.maxz).toBe(0)
      expect(collider.kind).toBe('roof')
      expect(collider.map).toBe(false)
      expect(collider.structureId).toBe('house-1')
    })

    it('defaults the base height to zero', () => {
      const collider = Collider.fromBox({
        x: 0,
        z: 0,
        width: 1,
        height: 2,
        depth: 1,
      })
      expect(collider.miny).toBe(0)
      expect(collider.maxy).toBe(2)
    })

    it('ignores the box geometry keys in the resulting descriptor', () => {
      const collider = Collider.fromBox({
        x: 0,
        z: 0,
        width: 1,
        height: 1,
        depth: 1,
      })
      expect(collider.toDescriptor()).not.toHaveProperty('x')
      expect(collider.toDescriptor()).not.toHaveProperty('width')
    })

    it('rejects invalid boxes', () => {
      // @ts-expect-error deliberately invalid input
      expect(() => Collider.fromBox(null)).toThrow(TypeError)
      expect(() =>
        Collider.fromBox({ x: 0, z: 0, width: 0, height: 1, depth: 1 }),
      ).toThrow(RangeError)
      expect(() =>
        Collider.fromBox({ x: 0, z: 0, width: 1, height: -1, depth: 1 }),
      ).toThrow(RangeError)
      expect(() =>
        // @ts-expect-error deliberately invalid input
        Collider.fromBox({ x: 0, z: 0, width: 1, height: 1 }),
      ).toThrow(TypeError)
    })
  })

  describe('cloning', () => {
    it('returns an independent collider with the same fields', () => {
      const original = new Collider({
        ...BASE,
        kind: 'crate',
        destructible: true,
        hp: 42,
        maxhp: 42,
        score: 25,
      })
      const copy = original.clone()
      expect(copy).not.toBe(original)
      expect(copy).toBeInstanceOf(Collider)
      expect(copy.toDescriptor()).toEqual(original.toDescriptor())
      copy.setAlive(false)
      copy.hp = 0
      expect(original.alive).toBe(true)
      expect(original.hp).toBe(42)
    })
  })

  describe('lifecycle', () => {
    it('setAlive returns the chainable collider', () => {
      const collider = new Collider(BASE)
      expect(collider.setAlive(false)).toBe(collider)
      expect(collider.alive).toBe(false)
      // @ts-expect-error deliberately invalid input
      expect(() => collider.setAlive(0)).toThrow(TypeError)
    })

    it('setSolid updates the solid flag', () => {
      const collider = new Collider(BASE)
      expect(collider.setSolid(false)).toBe(collider)
      expect(collider.solid).toBe(false)
      // @ts-expect-error deliberately invalid input
      expect(() => collider.setSolid('no')).toThrow(TypeError)
    })

    it('deactivate makes the collider dead and non-solid', () => {
      const collider = new Collider(BASE)
      expect(collider.deactivate()).toBe(collider)
      expect(collider.alive).toBe(false)
      expect(collider.solid).toBe(false)
    })

    it('setStructureId attaches and detaches the owning structure', () => {
      const collider = new Collider(BASE)
      expect(collider.setStructureId('house-2')).toBe(collider)
      expect(collider.structureId).toBe('house-2')
      expect(collider.setStructureId(null).structureId).toBeNull()
      expect(() => collider.setStructureId('')).toThrow(TypeError)
    })
  })
})
