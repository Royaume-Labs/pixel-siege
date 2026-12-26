import { describe, expect, it } from 'vitest'
import { KINGDOM_ARMS } from './kingdom-arms.ts'
import { skinKey, skinPrice, skinsOf } from './skins.ts'

describe('weapon skins', () => {
  it('gives every weapon in play one skin per rarity', () => {
    for (const weapon of Object.keys(KINGDOM_ARMS)) {
      expect(skinsOf(weapon).map((skin) => skin.rarity)).toEqual([
        'common',
        'rare',
        'epic',
        'legendary',
      ])
    }
    const legends = Object.keys(KINGDOM_ARMS).map((id) => skinsOf(id)[3]!.name)
    expect(new Set(legends).size).toBe(legends.length)
  })

  it('prices by type of weapon and rarity, the common one never', () => {
    expect(skinPrice('rifle', 'base')).toBeNull()
    expect(skinPrice('nope', 'camo')).toBeNull()
    expect(skinPrice('rifle', 'royal')).toBe(6000)
    expect(skinPrice('pistol', 'royal')).toBeLessThan(6000)
    // A universal skin costs the same whatever weapon it is picked from.
    expect(skinPrice('pistol', 'camo')).toBe(skinPrice('rifle', 'camo'))
    expect(skinKey('rifle', 'camo')).toBe('*:camo')
    expect(skinKey('rifle', 'royal')).toBe('rifle:royal')
  })
})
