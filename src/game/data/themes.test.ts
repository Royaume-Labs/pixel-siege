import { describe, expect, it } from 'vitest'
import { THEMES } from './themes.ts'
import { expectDeeplyFrozen } from './frozen.test-helper.ts'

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
      // @ts-expect-error -- deliberate mutation of a frozen table
      THEMES.push(THEMES[0])
    }).toThrow(TypeError)
    expect(() => {
      THEMES[0].fogD = 1
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      THEMES[0].ground.push('#000000')
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      THEMES[0].walls[0] = '#000000'
    }).toThrow(TypeError)
  })
})
