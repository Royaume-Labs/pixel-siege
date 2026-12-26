import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { KINGDOM_ARMS } from './kingdom-arms.ts'
import { skinFile, skinKey, skinPrice, skinsOf } from './skins.ts'

describe('weapon skins', () => {
  it('has the files of every skin of every weapon in play', () => {
    for (const weapon of Object.keys(KINGDOM_ARMS)) {
      const [base, ...skins] = skinsOf(weapon)
      expect(base!.id).toBe('base')
      expect(skins.filter((skin) => skin.universal)).toHaveLength(19)
      for (const { id, glow } of skins) {
        const kinds = glow
          ? (['', '-icon', '-glow'] as const)
          : (['', '-icon'] as const)
        for (const kind of kinds) {
          expect(existsSync(`public${skinFile(weapon, id, kind)}`)).toBe(true)
        }
      }
    }
  })

  it('prices by type of weapon and rarity, the base look never', () => {
    expect(skinPrice('rifle', 'base')).toBeNull()
    expect(skinPrice('rifle', 'nope')).toBeNull()
    expect(skinPrice('rifle', 'roi-debene')).toBe(10_000)
    expect(skinPrice('pistol', 'classique')).toBeLessThan(500)
    // A universal skin costs the same whatever weapon it is picked from.
    expect(skinPrice('pistol', 'sakura')).toBe(skinPrice('rifle', 'sakura'))
    expect(skinKey('rifle', 'sakura')).toBe('*:sakura')
    expect(skinKey('rifle', 'roi-debene')).toBe('rifle:roi-debene')
  })
})
