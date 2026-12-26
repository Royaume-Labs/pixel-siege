import { describe, expect, it } from 'vitest'
import { purchasePrice, upgradePrice, weaponPrice } from './pricing.ts'

describe('pricing', () => {
  it('rises with the rarity and the type of weapon', () => {
    const rifle = { id: 'rifle', rarity: 0 }
    expect(weaponPrice(rifle, 9)).toBe(200)
    expect(weaponPrice({ ...rifle, rarity: 2 }, 9)).toBe(400)
    expect(weaponPrice({ id: 'rocket', rarity: 0 }, 9)).toBe(340)
    expect(upgradePrice(rifle, 9)).toBe(170)
  })

  it('rises with each boss and stops at twice the first price', () => {
    const rifle = { id: 'rifle', rarity: 0 }
    expect(weaponPrice(rifle, 19)).toBe(220)
    expect(weaponPrice(rifle, 109)).toBe(400)
    expect(weaponPrice(rifle, 499)).toBe(400)
    expect(weaponPrice({ id: 'rocket', rarity: 4 }, 499)).toBe(2720)
  })

  it('sells only weapons and upgrades, before a boss', () => {
    const rifle = { id: 'rifle', rarity: 0 }
    expect(purchasePrice('weapon', 9, rifle)).toBe(200)
    expect(purchasePrice('weapon', 8, rifle)).toBeNull()
    expect(purchasePrice('weapon', 9)).toBeNull()
    expect(purchasePrice('weapon', 9, { id: 'x', rarity: 0 })).toBeNull()
    expect(purchasePrice('upgrade', 9, { id: 'rifle', rarity: 4 })).toBeNull()
    expect(purchasePrice('toString', 3)).toBeNull()
    expect(purchasePrice('toString', 9)).toBeNull()
  })
})

describe('the stations of the kingdom', () => {
  const common = { id: 'rifle', rarity: 0 }
  const legendary = { id: 'rifle', rarity: 4 }

  it('sell supplies dearer as the waves go', () => {
    expect(purchasePrice('grenade', 3)).toBe(350)
    expect(purchasePrice('medkit', 400)).toBe(1000)
  })

  it('price weapons, tunes and rarity by the weapon and the wave', () => {
    expect(purchasePrice('armory', 3, common)).toBe(200)
    expect(purchasePrice('tune-magazine', 3, common)).toBe(300)
    expect(purchasePrice('tune-magazine', 3, legendary)).toBe(1200)
    expect(purchasePrice('tune-magazine', 400, legendary)).toBe(2400)
    expect(purchasePrice('forge', 3, common)).toBe(170)
    expect(purchasePrice('forge', 3, legendary)).toBeNull()
    expect(purchasePrice('tune-magazine', 3)).toBeNull()
    expect(purchasePrice('tune-luck', 3, common)).toBeNull()
  })
})
