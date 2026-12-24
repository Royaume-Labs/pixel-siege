/// <reference types="node" />
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { litSeed } from '../world/scenario/occupancy.ts'
import { LIGHT_SOURCES } from './light-sources.ts'

describe('light sources', () => {
  it('lists models that exist, each with something that shines', () => {
    for (const [id, { lamps, windows }] of Object.entries(LIGHT_SOURCES)) {
      expect(existsSync(`public/assets/models/environment/${id}.glb`), id).toBe(
        true,
      )
      expect(lamps.length + windows.length, id).toBeGreaterThan(0)
    }
  })

  it('always picks the same lit buildings, about the share asked for', () => {
    const lit = Array.from({ length: 1000 }, (_, i) => litSeed(`b${i}`, 45))
    const on = lit.filter((seed) => seed > 0).length
    expect(on).toBeGreaterThan(400)
    expect(on).toBeLessThan(500)
    expect(litSeed('b1', 45)).toBe(lit[1])
  })
})
