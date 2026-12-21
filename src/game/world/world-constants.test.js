import { describe, expect, it } from 'vitest'

import { readLegacySource } from '../data/legacy-source.test-helper.js'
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
} from './world-constants.js'

const legacySource = readLegacySource()
const legacyLine = legacySource.match(
  /const T=([\d.]+), MAP=(\d+), HALF=MAP\*T\/2;/,
)

describe('world constants', () => {
  it('keeps the legacy grid size, tile size and half extent', () => {
    expect(legacyLine).not.toBeNull()
    expect(MAP_SIZE).toBe(Number(legacyLine[2]))
    expect(TILE_SIZE).toBe(Number(legacyLine[1]))
    expect(WORLD_HALF_EXTENT).toBe((MAP_SIZE * TILE_SIZE) / 2)
  })

  it('keeps the legacy seed fallback and seed truncation length', () => {
    expect(legacySource).toContain(
      "(seedInput||'').toUpperCase().slice(0,16)||'ROYAUME'",
    )
    expect(DEFAULT_SEED).toBe('ROYAUME')
    expect(MAX_SEED_LENGTH).toBe(16)
  })

  it('keeps the legacy spawn point at the centre of the world', () => {
    expect(legacySource).toContain('WORLD.spawn={x:0,z:0}')
    expect(DEFAULT_SPAWN).toEqual({ x: 0, z: 0 })
    expect(Object.isFrozen(DEFAULT_SPAWN)).toBe(true)
  })

  it('keeps the legacy world border geometry', () => {
    expect(legacySource).toContain(
      "worldBox(-HALF-0.5,0,0,1.2,7,HALF*2+2.4,bc,{kind:'border'})",
    )
    expect(legacySource).toContain(
      "worldBox(HALF+0.5,0,0,1.2,7,HALF*2+2.4,bc,{kind:'border'})",
    )
    expect(legacySource).toContain(
      "worldBox(0,0,-HALF-0.5,HALF*2+2.4,7,1.2,bc,{kind:'border'})",
    )
    expect(legacySource).toContain(
      "worldBox(0,0,HALF+0.5,HALF*2+2.4,7,1.2,bc,{kind:'border'})",
    )
    expect(WORLD_BORDER).toEqual({
      offset: 0.5,
      thickness: 1.2,
      height: 7,
      length: WORLD_HALF_EXTENT * 2 + 2.4,
    })
    expect(Object.isFrozen(WORLD_BORDER)).toBe(true)
  })

  it('keeps the legacy occupancy cell values', () => {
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

  it('keeps the legacy wall sides and opening types', () => {
    expect(legacySource).toContain("const sides=['N','S','E','W'];")
    expect(legacySource).toContain("type:'door'")
    expect(legacySource).toContain("type:'window'")
    expect(legacySource).toContain("type:'gap'")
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
