import { describe, expect, it } from 'vitest'
import { THEMES } from './themes.js'
import {
  expectDeeplyFrozen,
  extractLegacyLiteral,
  readLegacySource,
} from './legacy-source.test-helper.js'

const legacyThemes = extractLegacyLiteral(readLegacySource(), 'const THEMES=')

describe('THEMES', () => {
  it('contains the five legacy themes in order', () => {
    expect(THEMES.map((theme) => theme.id)).toEqual([
      'ruins',
      'desert',
      'neon',
      'boreal',
      'toxic',
    ])
  })

  it('matches the legacy definitions exactly', () => {
    expect(THEMES).toEqual(legacyThemes)
  })

  it('preserves the legacy property order of every theme', () => {
    THEMES.forEach((theme, index) => {
      expect(Object.keys(theme)).toEqual(Object.keys(legacyThemes[index]))
    })
  })

  it('keeps the nested palettes as arrays with the legacy content', () => {
    THEMES.forEach((theme, index) => {
      expect(Array.isArray(theme.ground)).toBe(true)
      expect(Array.isArray(theme.walls)).toBe(true)
      expect(theme.ground).toEqual(legacyThemes[index].ground)
      expect(theme.walls).toEqual(legacyThemes[index].walls)
    })
  })

  it('is deeply immutable', () => {
    expectDeeplyFrozen(THEMES)

    expect(() => {
      THEMES.push(legacyThemes[0])
    }).toThrow(TypeError)
    expect(() => {
      THEMES[0].fogD = 1
    }).toThrow(TypeError)
    expect(() => {
      THEMES[0].ground.push('#000000')
    }).toThrow(TypeError)
    expect(() => {
      THEMES[0].walls[0] = '#000000'
    }).toThrow(TypeError)
  })
})
