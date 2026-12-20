import { describe, expect, it } from 'vitest'
import { WEAPONS } from './weapons.js'
import {
  expectDeeplyFrozen,
  extractLegacyLiteral,
  readLegacySource,
} from './legacy-source.test-helper.js'

const legacyWeapons = extractLegacyLiteral(readLegacySource(), 'const WEAPONS=')

describe('WEAPONS', () => {
  it('contains the twelve legacy weapons in order', () => {
    expect(WEAPONS.map((weapon) => weapon.id)).toEqual([
      'pistol',
      'smg',
      'shotgun',
      'rifle',
      'sniper',
      'railgun',
      'minigun',
      'rocket',
      'flamer',
      'tesla',
      'axe',
      'duals',
    ])
  })

  it('matches the legacy definitions exactly', () => {
    expect(WEAPONS).toEqual(legacyWeapons)
  })

  it('preserves the legacy property order of every weapon', () => {
    WEAPONS.forEach((weapon, index) => {
      expect(Object.keys(weapon)).toEqual(Object.keys(legacyWeapons[index]))
    })
  })

  it('keeps the weapon-specific nested configurations', () => {
    const byId = Object.fromEntries(
      WEAPONS.map((weapon) => [weapon.id, weapon]),
    )

    expect(byId.rocket.rocket).toEqual({ speed: 34, radius: 5.5, dmg: 150 })
    expect(byId.flamer.flamer).toEqual({ range: 9.5 })
    expect(byId.tesla.tesla).toEqual({ range: 11, chain: 4 })
    expect(byId.axe.melee).toEqual({ range: 3.0, arc: 1.3, knock: 9 })

    for (const weapon of WEAPONS) {
      const legacy = legacyWeapons.find((entry) => entry.id === weapon.id)

      for (const key of ['rocket', 'flamer', 'tesla', 'melee']) {
        expect(Object.hasOwn(weapon, key)).toBe(Object.hasOwn(legacy, key))
      }
    }
  })

  it('keeps the infinite melee ammunition as Infinity', () => {
    const axe = WEAPONS.find((weapon) => weapon.id === 'axe')

    expect(axe.mag).toBe(Number.POSITIVE_INFINITY)
    expect(axe.ammoMax).toBe(Number.POSITIVE_INFINITY)
  })

  it('is deeply immutable', () => {
    expectDeeplyFrozen(WEAPONS)

    expect(() => {
      WEAPONS.pop()
    }).toThrow(TypeError)
    expect(() => {
      WEAPONS[0].dmg = 999
    }).toThrow(TypeError)

    const rocket = WEAPONS.find((weapon) => weapon.id === 'rocket')
    expect(() => {
      rocket.rocket.radius = 1
    }).toThrow(TypeError)
  })
})
