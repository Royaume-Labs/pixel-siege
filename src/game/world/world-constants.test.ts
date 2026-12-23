import { describe, expect, it } from 'vitest'

import {
  DEFAULT_SEED,
  DEFAULT_SPAWN,
  ENTRANCE_STATES,
  MAP_SIZE,
  MAX_SEED_LENGTH,
  OCCUPANCY,
  OPENING_SIDES,
  OPENING_TYPES,
  STRUCTURE_CATEGORIES,
  TILE_SIZE,
  WORLD_BORDER,
  WORLD_HALF_EXTENT,
} from './world-constants.ts'

describe('world constants', () => {
  it('keeps the grid size, tile size and half extent', () => {
    expect(MAP_SIZE).toBe(64)
    expect(TILE_SIZE).toBe(2.5)
    expect(WORLD_HALF_EXTENT).toBe((MAP_SIZE * TILE_SIZE) / 2)
  })

  it('keeps the seed fallback and seed truncation length', () => {
    expect(DEFAULT_SEED).toBe('ROYAUME')
    expect(MAX_SEED_LENGTH).toBe(16)
  })

  it('keeps the spawn point at the centre of the world', () => {
    expect(DEFAULT_SPAWN).toEqual({ x: 0, z: 0 })
    expect(Object.isFrozen(DEFAULT_SPAWN)).toBe(true)
  })

  it('keeps the world border geometry', () => {
    expect(WORLD_BORDER).toEqual({
      offset: 0.5,
      thickness: 1.2,
      height: 7,
      length: WORLD_HALF_EXTENT * 2 + 2.4,
    })
    expect(Object.isFrozen(WORLD_BORDER)).toBe(true)
  })

  it('keeps the occupancy cell values', () => {
    expect(OCCUPANCY).toEqual({
      FREE: 0,
      STRUCTURE: 1,
      ACCESSORY: 2,
      ROAD: 3,
    })
  })

  it('defines the two structure categories', () => {
    expect(STRUCTURE_CATEGORIES).toEqual({
      BUILDING: 'building',
      PROP: 'prop',
    })
  })

  it('keeps the wall sides and opening types', () => {
    expect(OPENING_SIDES).toEqual(['N', 'S', 'E', 'W'])
    expect(OPENING_TYPES).toEqual({
      DOOR: 'door',
      WINDOW: 'window',
      GAP: 'gap',
    })
  })

  it('defines the access point runtime states', () => {
    expect(ENTRANCE_STATES).toEqual({ OPEN: 'open', CLOSED: 'closed' })
    expect(Object.isFrozen(ENTRANCE_STATES)).toBe(true)
  })
})
