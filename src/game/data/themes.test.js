import { describe, expect, it } from 'vitest'
import { THEMES } from './themes.js'
import { expectDeeplyFrozen } from './frozen.test-helper.js'

describe('THEMES', () => {
  it('contains the five themes in order', () => {
    expect(THEMES.map((theme) => theme.id)).toEqual([
      'ruins',
      'desert',
      'neon',
      'boreal',
      'toxic',
    ])
  })

  it('keeps the definitions unchanged', () => {
    expect(THEMES).toMatchSnapshot()
  })

  it('is deeply immutable', () => {
    expectDeeplyFrozen(THEMES)

    expect(() => {
      THEMES.push(THEMES[0])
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
