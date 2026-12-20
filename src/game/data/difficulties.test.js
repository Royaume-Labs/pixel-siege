import { describe, expect, it } from 'vitest'
import { DIFFICULTIES } from './difficulties.js'
import {
  expectDeeplyFrozen,
  extractLegacyLiteral,
  readLegacySource,
} from './legacy-source.test-helper.js'

const legacyDiffs = extractLegacyLiteral(readLegacySource(), 'const DIFFS=')

describe('DIFFICULTIES', () => {
  it('contains the four legacy difficulties in order', () => {
    expect(Object.keys(DIFFICULTIES)).toEqual([
      'easy',
      'normal',
      'hard',
      'nightmare',
    ])
  })

  it('matches the legacy definitions exactly', () => {
    expect(DIFFICULTIES).toEqual(legacyDiffs)
  })

  it('preserves the legacy property order of every difficulty', () => {
    for (const id of Object.keys(legacyDiffs)) {
      expect(Object.keys(DIFFICULTIES[id])).toEqual(
        Object.keys(legacyDiffs[id]),
      )
      expect(DIFFICULTIES[id].id).toBe(id)
    }
  })

  it('keeps the starting weapon lists as arrays with the legacy content', () => {
    for (const id of Object.keys(legacyDiffs)) {
      expect(Array.isArray(DIFFICULTIES[id].start)).toBe(true)
      expect(DIFFICULTIES[id].start).toEqual(legacyDiffs[id].start)
    }
  })

  it('keeps the unused legacy extraHeal flag untouched', () => {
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
      DIFFICULTIES.insane = DIFFICULTIES.easy
    }).toThrow(TypeError)
    expect(() => {
      DIFFICULTIES.easy.start.push('axe')
    }).toThrow(TypeError)
  })
})
