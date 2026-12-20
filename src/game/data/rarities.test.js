import { describe, expect, it } from 'vitest'
import { RARITIES } from './rarities.js'
import {
  expectDeeplyFrozen,
  extractLegacyLiteral,
  readLegacySource,
} from './legacy-source.test-helper.js'

const legacyRarities = extractLegacyLiteral(
  readLegacySource(),
  'const RARITIES=',
)

describe('RARITIES', () => {
  it('contains the five legacy rarities in order', () => {
    expect(RARITIES.map((rarity) => rarity.id)).toEqual([
      'common',
      'uncommon',
      'rare',
      'epic',
      'legendary',
    ])
  })

  it('matches the legacy definitions exactly', () => {
    expect(RARITIES).toEqual(legacyRarities)
  })

  it('preserves the legacy property order of every rarity', () => {
    RARITIES.forEach((rarity, index) => {
      expect(Object.keys(rarity)).toEqual(Object.keys(legacyRarities[index]))
    })
  })

  it('does not carry the mutable legacy idx property', () => {
    for (const rarity of RARITIES) {
      expect(Object.hasOwn(rarity, 'idx')).toBe(false)
    }
  })

  it('is deeply immutable', () => {
    expectDeeplyFrozen(RARITIES)

    expect(() => {
      RARITIES[0].mul = 10
    }).toThrow(TypeError)
    expect(() => {
      RARITIES[0].idx = 0
    }).toThrow(TypeError)
    expect(() => {
      RARITIES.push(legacyRarities[0])
    }).toThrow(TypeError)
  })
})
