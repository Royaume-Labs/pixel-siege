import { describe, expect, it } from 'vitest'
import { ENEMIES } from './enemies.ts'
import { expectDeeplyFrozen } from './frozen.test-helper.ts'

describe('ENEMIES', () => {
  it('contains the five enemy archetypes in order', () => {
    expect(Object.keys(ENEMIES)).toEqual([
      'grunt',
      'runner',
      'spitter',
      'brute',
      'drone',
    ])
  })

  it('keeps the definitions unchanged', () => {
    expect(ENEMIES).toMatchSnapshot()
  })

  it('keeps the archetype flags and ranged configuration', () => {
    expect(ENEMIES.spitter).toMatchObject({
      ranged: true,
      range: 13,
      fireCd: 2.1,
      projSpd: 15,
    })
    expect(ENEMIES.brute).toMatchObject({ heavy: true })
    expect(ENEMIES.drone).toMatchObject({
      flying: true,
      ranged: true,
      range: 17,
      fireCd: 1.6,
      projSpd: 24,
    })
    expect(ENEMIES.grunt.ranged).toBeUndefined()
    expect(ENEMIES.runner.flying).toBeUndefined()
  })

  it('is deeply immutable', () => {
    expectDeeplyFrozen(ENEMIES)

    expect(() => {
      ENEMIES.grunt.hp = 1
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      ENEMIES.ghost = ENEMIES.grunt
    }).toThrow(TypeError)
  })
})
