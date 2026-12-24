import { describe, expect, it } from 'vitest'
import { DIFFICULTIES } from './difficulties.ts'
import { expectDeeplyFrozen } from './frozen.test-helper.ts'

describe('DIFFICULTIES', () => {
  it('contains the four difficulties in order', () => {
    expect(Object.keys(DIFFICULTIES)).toEqual([
      'easy',
      'normal',
      'hard',
      'nightmare',
    ])
  })

  it('keeps the definitions unchanged', () => {
    expect(DIFFICULTIES).toMatchSnapshot()
  })

  it('keeps the unused extraHeal flag untouched', () => {
    expect(DIFFICULTIES.easy.extraHeal).toBe(true)
    expect(DIFFICULTIES.normal.extraHeal).toBe(false)
    expect(DIFFICULTIES.hard.extraHeal).toBe(false)
    expect(DIFFICULTIES.nightmare.extraHeal).toBe(false)
  })

  it('is deeply immutable', () => {
    expectDeeplyFrozen(DIFFICULTIES)

    expect(() => {
      DIFFICULTIES.easy.hp = 5
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      DIFFICULTIES.insane = DIFFICULTIES.easy
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      DIFFICULTIES.easy.start.push('axe')
    }).toThrow(TypeError)
  })
})
