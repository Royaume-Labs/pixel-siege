import { describe, expect, it } from 'vitest'

import { Entity } from './entity.ts'

describe('Entity', () => {
  it('stores its identity, a copy of its position and starts alive', () => {
    const position = { x: 1, y: 2, z: 3 }
    const entity = new Entity({ id: 7, type: 'pickup', position })

    expect(entity.id).toBe(7)
    expect(entity.type).toBe('pickup')
    expect(entity.position).toEqual(position)
    expect(entity.position).not.toBe(position)
    expect(entity.alive).toBe(true)
  })

  it('defaults to the world origin', () => {
    expect(new Entity({ id: 1, type: 'chest' }).position).toEqual({
      x: 0,
      y: 0,
      z: 0,
    })
  })

  it('rejects a zero, missing or fractional id', () => {
    expect(() => new Entity({ id: 0, type: 'enemy' })).toThrow(TypeError)
    // @ts-expect-error -- deliberately missing id
    expect(() => new Entity({ type: 'enemy' })).toThrow(TypeError)
    expect(() => new Entity({ id: 1.5, type: 'enemy' })).toThrow(TypeError)
  })

  it('rejects an empty type', () => {
    expect(() => new Entity({ id: 1, type: '' })).toThrow(TypeError)
  })
})
