import { describe, expect, it } from 'vitest'
import { RARITIES } from './rarities.ts'
import { expectDeeplyFrozen } from './frozen.test-helper.ts'

describe('RARITIES', () => {
  it('contains the five rarities in order', () => {
    expect(RARITIES.map((rarity) => rarity.id)).toEqual([
      'common',
      'uncommon',
      'rare',
      'epic',
      'legendary',
    ])
  })

  it('keeps the definitions unchanged', () => {
    expect(RARITIES).toMatchSnapshot()
  })

  it('does not carry the mutable idx property', () => {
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
      // @ts-expect-error -- deliberate mutation of a frozen table
      RARITIES[0].idx = 0
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      RARITIES.push(RARITIES[0])
    }).toThrow(TypeError)
  })
})
