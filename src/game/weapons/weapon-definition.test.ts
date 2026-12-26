import { describe, expect, it } from 'vitest'
import type { RarityAsset, WeaponConfig } from './types.ts'
import { defineWeapon, normalizePayloads } from './weapon-definition.ts'

function minimalConfig(overrides = {}) {
  return {
    id: 'test-gun',
    stats: { damage: 10, cooldown: 0.25 },
    trigger: { type: 'tap' },
    delivery: { type: 'hitscan' },
    ...overrides,
  }
}

describe('defineWeapon', () => {
  it('validates the required fields', () => {
    // Deliberately invalid configurations.
    expect(() => defineWeapon(null!)).toThrow(TypeError)
    expect(() => defineWeapon({} as WeaponConfig)).toThrow(/Weapon id/)
    expect(() =>
      defineWeapon({
        id: 'gun',
        trigger: { type: 'tap' },
      } as WeaponConfig),
    ).toThrow(/stats/)
    expect(() =>
      defineWeapon(
        minimalConfig({
          stats: {},
        }),
      ),
    ).toThrow(/stats.damage/)
    expect(() =>
      defineWeapon(
        minimalConfig({
          stats: { damage: 10 },
        }),
      ),
    ).toThrow(/stats.cooldown/)
    expect(() =>
      defineWeapon(
        minimalConfig({
          stats: { damage: '10', cooldown: 1 },
        }),
      ),
    ).toThrow(/stats.damage/)
    expect(() =>
      defineWeapon(
        minimalConfig({
          stats: { damage: 10, cooldown: 1, mag: NaN },
        }),
      ),
    ).toThrow(/stats.mag/)
    expect(() => defineWeapon(minimalConfig({ trigger: null }))).toThrow(/trigger/)
    expect(() =>
      defineWeapon(
        minimalConfig({
          delivery: { type: '' },
        }),
      ),
    ).toThrow(/delivery/)
  })

  it('normalizes the payload to an ordered non-empty list', () => {
    expect(normalizePayloads(undefined)).toEqual([{ type: 'damage' }])
    expect(
      normalizePayloads([
        { type: 'damage' },
        { type: 'explode' },
      ]),
    ).toEqual([
      { type: 'damage' },
      { type: 'explode' },
    ])
    expect(() => normalizePayloads([])).toThrow(RangeError)
    expect(() =>
      normalizePayloads([
        { type: 'damage' },
        null!,
      ]),
    ).toThrow(/payload\[1\]/)

    const definition = defineWeapon(minimalConfig())
    expect(definition.payload).toEqual([{ type: 'damage' }])
  })

  it('accepts a single payload object and a payload list', () => {
    const single = defineWeapon(
      minimalConfig({
        payload: { type: 'damage' },
      }),
    )
    expect(single.payload).toEqual([{ type: 'damage' }])

    const list = defineWeapon(
      minimalConfig({
        payload: [
          { type: 'damage' },
          { type: 'knockback', strength: 4 },
        ],
      }),
    )
    expect(list.payload).toHaveLength(2)
    expect(list.payload[1]).toEqual({ type: 'knockback', strength: 4 })
  })

  it('rejects malformed modifier descriptors', () => {
    expect(() =>
      defineWeapon(
        minimalConfig({
          modifiers: [
            { type: 'pierce' },
            null,
          ],
        }),
      ),
    ).toThrow(/modifiers\[1\]/)
  })

  it('returns a deeply frozen definition with defaults', () => {
    const definition = defineWeapon(
      minimalConfig({
        modifiers: [{ type: 'pierce', count: 2 }],
        presentation: { modelAssetId: 'WEAPON_TEST' },
        tags: ['custom'],
      }),
    )

    expect(Object.isFrozen(definition)).toBe(true)
    expect(Object.isFrozen(definition.stats)).toBe(true)
    expect(Object.isFrozen(definition.trigger)).toBe(true)
    expect(Object.isFrozen(definition.modifiers)).toBe(true)
    expect(Object.isFrozen(definition.modifiers[0])).toBe(true)
    expect(Object.isFrozen(definition.payload)).toBe(true)
    expect(Object.isFrozen(definition.presentation)).toBe(true)
    expect(Object.isFrozen(definition.presentation.rarityAssets)).toBe(true)

    expect(definition.legacy).toBeNull()
    expect(definition.tags).toEqual(['custom'])
    expect(definition.presentation.modelAssetId).toBe('WEAPON_TEST')
    expect(definition.presentation.rarityAssets).toEqual({})
    expect(definition.stats).toEqual({ damage: 10, cooldown: 0.25 })
  })

  it('keeps per-rarity presentation assets without sharing references', () => {
    const rarityAssets: Record<string, RarityAsset> = {
      rare: { textureAssetId: 'TEX_RARE' },
      epic: { modelAssetId: 'MODEL_EPIC' },
    }
    const definition = defineWeapon(
      minimalConfig({
        presentation: { rarityAssets },
      }),
    )

    rarityAssets.rare = { textureAssetId: 'MUTATED' }
    rarityAssets.common = { textureAssetId: 'TEX_COMMON' }
    delete rarityAssets.epic

    expect(definition.presentation.rarityAssets).toEqual({
      rare: { textureAssetId: 'TEX_RARE' },
      epic: { modelAssetId: 'MODEL_EPIC' },
    })
  })
})
