import { describe, expect, it } from 'vitest'
import { MODS } from './mods.js'
import { expectDeeplyFrozen } from './frozen.test-helper.js'

describe('MODS', () => {
  it('contains the twelve mods in order', () => {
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

  it('keeps the definitions unchanged', () => {
    expect(MODS).toMatchSnapshot()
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
