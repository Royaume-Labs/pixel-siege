import { describe, expect, it } from 'vitest'
import { purchasePrice, upgradePrice, weaponPrice } from './pricing.ts'

describe('pricing', () => {
  it('rises with the rarity, the type of weapon and the wave', () => {
    const rifle = { id: 'rifle', rarity: 0 }
    expect(weaponPrice(rifle, 1)).toBe(300)
    expect(weaponPrice({ ...rifle, rarity: 2 }, 1)).toBe(600)
    expect(weaponPrice({ id: 'rocket', rarity: 0 }, 1)).toBe(510)
    expect(weaponPrice(rifle, 9)).toBe(500)
    expect(upgradePrice(rifle, 1)).toBe(250)
  })

  it('refuses what does not exist', () => {
    expect(purchasePrice('weapon', 1)).toBeNull()
    expect(purchasePrice('weapon', 1, { id: 'x', rarity: 0 })).toBeNull()
    expect(purchasePrice('upgrade', 1, { id: 'rifle', rarity: 4 })).toBeNull()
    expect(purchasePrice('toString', 1)).toBeNull()
    expect(purchasePrice('ammo', 1)).toBe(80)
  })
})
