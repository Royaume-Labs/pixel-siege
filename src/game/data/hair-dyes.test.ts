/// <reference types="node" />
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CHARACTER_BODIES } from './character-bodies.ts'
import { DEFAULT_HAIR_DYE, HAIR_DYES } from './hair-dyes.ts'
import { expectDeeplyFrozen } from './frozen.test-helper.ts'
import { ASSET_PATHS, HAIR_DYE_TEXTURES } from '../render/asset-registry.ts'

describe('HAIR_DYES', () => {
  it('has a French label and a colour per dye, brown by default', () => {
    for (const [id, dye] of Object.entries(HAIR_DYES)) {
      expect(dye.id).toBe(id)
      expect(dye.label).not.toBe('')
      expect(dye.color).toMatch(/^#[0-9a-f]{6}$/)
    }
    expect(DEFAULT_HAIR_DYE).toBe('brown')
    expectDeeplyFrozen(HAIR_DYES)
  })

  it('has one texture file per body for every dye but the embedded one', () => {
    for (const body of Object.keys(CHARACTER_BODIES)) {
      expect(HAIR_DYE_TEXTURES[body][DEFAULT_HAIR_DYE]).toBeUndefined()
      for (const dye of Object.keys(HAIR_DYES)) {
        if (dye === DEFAULT_HAIR_DYE) continue
        const path = ASSET_PATHS[HAIR_DYE_TEXTURES[body][dye]]
        const file = new URL(`../../../public/assets/${path}`, import.meta.url)
        expect(existsSync(file), path).toBe(true)
      }
    }
  })
})
