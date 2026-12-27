import { describe, expect, it } from 'vitest'
import { buildWeaponDefinitions } from '@/game/weapons/weapon-arsenal'
import { CRITICAL_MULTIPLIER, TUNE_LEVELS, TUNES, critChance, pierceChance, tuneFactor, tunesOf } from '@/game/data/stations'

const definition = (id: string) => buildWeaponDefinitions().find((entry) => entry.id === id)!

describe('the workbench', () => {
  it('opens one level per rarity, up to four', () => {
    expect(TUNE_LEVELS).toBe(4)
    expect([0, 1, 2, 3, 4, 9].map((rarity) => Math.min(TUNE_LEVELS, rarity + 1))).toEqual([1, 2, 3, 4, 4, 4])
  })

  it('offers only what a kind of weapon has', () => {
    expect(tunesOf({ definition: definition('axe') })).toEqual(['damage', 'crit', 'rate'])
    expect(tunesOf({ definition: definition('katana') })).toEqual(['damage', 'crit', 'rate'])
    expect(tunesOf({ definition: definition('grenade') })).toEqual(['damage'])
    // A hitscan with spread has a precision; one without, none. Every firearm has bullets to send through a zombie.
    expect(tunesOf({ definition: definition('pistol') })).toEqual(['damage', 'rate', 'magazine', 'reload', 'accuracy', 'pierce'])
    expect(tunesOf({ definition: definition('sniper') })).toContain('accuracy')
    expect(tunesOf({ definition: definition('sniper') })).toContain('pierce')
    expect(tunesOf({ definition: definition('rocket') })).not.toContain('accuracy')

    for (const id of ['rocket', 'tesla', 'grenade', 'axe', 'katana']) {
      expect(tunesOf({ definition: definition(id) }), id).not.toContain('pierce')
    }
    // A firearm that scatters not has no precision to improve; one without a magazine, none to fill.
    const pistol = definition('pistol')
    expect(
      tunesOf({
        definition: {
          ...pistol,
          stats: { ...pistol.stats, spread: 0 },
        },
      }),
    ).toEqual(['damage', 'rate', 'magazine', 'reload', 'pierce'])
    expect(
      tunesOf({
        definition: {
          ...pistol,
          stats: { ...pistol.stats, mag: undefined },
        },
      }),
    ).toEqual(['damage', 'rate', 'accuracy', 'pierce'])

    for (const { id } of buildWeaponDefinitions()) {
      const tunes = tunesOf({ definition: definition(id) })
      expect(tunes, id).toContain('damage')
      expect(new Set(tunes).size, id).toBe(tunes.length)
    }
  })

  it('makes a blow critical by the level bought, never without one', () => {
    expect(critChance(undefined)).toBe(0)
    expect(critChance({})).toBe(0)
    expect(critChance({ crit: 1 })).toBeCloseTo(0.1)
    expect(critChance({ crit: 4 })).toBe(0.4)
    expect(critChance({ crit: 9 })).toBe(0.4)
    expect(CRITICAL_MULTIPLIER).toBe(2)
  })

  it('lets a bullet go through by the level bought, a quarter a level, and never without one', () => {
    expect(TUNES.pierce).toEqual({ name: 'PERÇANT', step: 0.25, price: TUNES.damage.price })
    expect(pierceChance(undefined)).toBe(0)
    expect(pierceChance({})).toBe(0)
    expect([1, 2, 3, 4, 9].map((pierce) => pierceChance({ pierce }))).toEqual([0.25, 0.5, 0.75, 1, 1])
  })

  it('turns a level into a factor of the characteristic', () => {
    expect(tuneFactor(undefined, 'damage')).toBe(1)
    expect(tuneFactor({ damage: 2 }, 'damage')).toBeCloseTo(1 + 2 * TUNES.damage.step)
    expect(tuneFactor({ magazine: 1 }, 'magazine')).toBeCloseTo(1 + TUNES.magazine.step)
    expect(tuneFactor({ rate: 3 }, 'rate')).toBeCloseTo(1 - 3 * TUNES.rate.step)
    expect(tuneFactor({ damage: 2 }, 'rate')).toBe(1)
  })
})
