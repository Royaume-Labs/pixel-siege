import { describe, expect, it } from 'vitest'
import { RARITIES } from '../data/rarities.ts'
import {
  MOD_EFFECTS,
  damageMultiplier,
  duplicateAmmoRefill,
  fireRateMultiplier,
  hasMod,
  magazineSize,
  pelletsFalloff,
  reloadMultiplier,
  spreadMultiplier,
  startingAmmo,
  weaponDamage,
} from './weapon-modifiers.ts'

describe('weapon modifiers', () => {
  it('reads mod identifiers from the run mod list', () => {
    expect(hasMod(['hawk', 'bigmag'], 'hawk')).toBe(true)
    expect(hasMod(['hawk'], 'rapidfire')).toBe(false)
    expect(hasMod([], 'hawk')).toBe(false)
    // Deliberately invalid input: a string is not a mod list.
    expect(hasMod('hawk' as unknown as string[], 'hawk')).toBe(false)
  })

  it('computes the legacy reload, fire rate, damage and spread multipliers', () => {
    expect(reloadMultiplier([])).toBe(1)
    expect(reloadMultiplier(['fastreload'])).toBe(0.65)
    expect(fireRateMultiplier([])).toBe(1)
    expect(fireRateMultiplier(['rapidfire'])).toBeCloseTo(1 / 1.18)
    expect(damageMultiplier([])).toBe(1)
    expect(damageMultiplier(['hawk'])).toBe(1.15)
    expect(spreadMultiplier([])).toBe(1)
    expect(spreadMultiplier(['hawk'])).toBe(0.7)
    for (const value of Object.values(MOD_EFFECTS)) {
      expect(Number.isFinite(value)).toBe(true)
    }
  })

  it('scales the magazine with bigmag and rarity, never below the base size', () => {
    const common = RARITIES[0]
    const rare = RARITIES[2]
    const legendary = RARITIES[4]

    expect(magazineSize(12, common, [])).toBe(12)
    expect(magazineSize(12, rare, [])).toBe(14)
    expect(magazineSize(12, legendary, [])).toBe(16)
    expect(magazineSize(12, common, ['bigmag'])).toBe(17)
    expect(magazineSize(12, legendary, ['bigmag'])).toBe(22)
    expect(magazineSize(Infinity, legendary, ['bigmag'])).toBe(Infinity)
  })

  it('scales the starting reserve ammunition with the difficulty factor and bigmag', () => {
    expect(startingAmmo(96, 1, [])).toBe(96)
    expect(startingAmmo(96, 0.5, [])).toBe(48)
    expect(startingAmmo(96, 1, ['bigmag'])).toBe(134)
    expect(startingAmmo(96, 0.5, ['bigmag'])).toBe(67)
    expect(startingAmmo(Infinity, 0.5, [])).toBe(Infinity)
  })

  it('computes the weapon damage from base damage, rarity and hawk', () => {
    const runtime = {
      definition: { stats: { damage: 26 } },
      damageMul: RARITIES[2].mul,
    }

    expect(weaponDamage(runtime, [])).toBeCloseTo(26 * 1.26)
    expect(weaponDamage(runtime, ['hawk'])).toBeCloseTo(26 * 1.26 * 1.15)
  })

  it('applies the pellet falloff only to multi-pellet shots', () => {
    expect(pelletsFalloff({ pellets: 1 }, 50)).toBe(1)
    expect(pelletsFalloff({ pellets: 9 }, 0)).toBe(1)
    expect(pelletsFalloff({ pellets: 9 }, 13)).toBeCloseTo(0.5)
    expect(pelletsFalloff({ pellets: 9 }, 26)).toBe(0.35)
    expect(pelletsFalloff({ pellets: 9 }, 200)).toBe(0.35)
  })

  it('computes the duplicate pickup refill at 35% of the reserve', () => {
    expect(duplicateAmmoRefill(96)).toBe(34)
    expect(duplicateAmmoRefill(48)).toBe(17)
    expect(duplicateAmmoRefill(Infinity)).toBe(Infinity)
  })
})
