import { describe, expect, it } from 'vitest'
import { MODS } from './mods.js'
import {
  expectDeeplyFrozen,
  extractLegacyLiteral,
  readLegacySource,
} from './legacy-source.test-helper.js'

const legacyMods = extractLegacyLiteral(readLegacySource(), 'const MODS=')

describe('MODS', () => {
  it('contains the twelve legacy mods in order', () => {
    expect(MODS.map((mod) => mod.id)).toEqual([
      'fastreload',
      'rapidfire',
      'bigmag',
      'shieldplus',
      'dashplus',
      'vampire',
      'explosive',
      'hardened',
      'hawk',
      'scavenger',
      'siphon',
      'lucky',
    ])
  })

  it('matches the legacy definitions exactly', () => {
    expect(MODS).toEqual(legacyMods)
  })

  it('preserves the legacy property order of every mod', () => {
    MODS.forEach((mod, index) => {
      expect(Object.keys(mod)).toEqual(Object.keys(legacyMods[index]))
    })
  })

  it('is deeply immutable', () => {
    expectDeeplyFrozen(MODS)

    expect(() => {
      MODS[0].desc = 'changed'
    }).toThrow(TypeError)
    expect(() => {
      MODS.splice(0, 1)
    }).toThrow(TypeError)
  })
})
