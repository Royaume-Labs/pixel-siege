import { describe, expect, it } from 'vitest'
import { ENEMIES } from './enemies.js'
import {
  expectDeeplyFrozen,
  extractLegacyLiteral,
  readLegacySource,
} from './legacy-source.test-helper.js'

const legacyEnemies = extractLegacyLiteral(
  readLegacySource(),
  'const ENEMY_DEFS=',
)

describe('ENEMIES', () => {
  it('contains the five legacy enemy archetypes in order', () => {
    expect(Object.keys(ENEMIES)).toEqual([
      'grunt',
      'runner',
      'spitter',
      'brute',
      'drone',
    ])
  })

  it('matches the legacy definitions exactly', () => {
    expect(ENEMIES).toEqual(legacyEnemies)
  })

  it('preserves the legacy property order of every enemy', () => {
    for (const kind of Object.keys(legacyEnemies)) {
      expect(Object.keys(ENEMIES[kind])).toEqual(
        Object.keys(legacyEnemies[kind]),
      )
    }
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
      ENEMIES.ghost = ENEMIES.grunt
    }).toThrow(TypeError)
  })
})
