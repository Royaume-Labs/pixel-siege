import { describe, expect, it } from 'vitest'
import { ASSET_TYPES } from './asset-registry.ts'
import { AssetManager } from './asset-manager.ts'
import {
  PRESENTATION_SLOTS,
  WEAPON_ASSET_SOURCES,
  resolveWeaponPresentation,
} from './weapon-presentation.ts'
import { createWeaponRegistry } from '../weapons/weapon-arsenal.ts'

function createDefinition(presentation = {}) {
  return {
    id: 'test-gun',
    presentation: {
      modelAssetId: 'WEAPON_TEST',
      ...presentation,
    },
  }
}

function createAssetManager(entries: [string, string, string?][] = []) {
  const manager = new AssetManager({ basePath: '/assets/' })
  for (const [id, path, type = ASSET_TYPES.MODEL] of entries) {
    manager.register(id, path, { type })
  }
  return manager
}

describe('resolveWeaponPresentation', () => {
  it('exposes the slot order and asset sources of the fallback chain', () => {
    expect(PRESENTATION_SLOTS).toEqual(['model', 'texture'])
    expect(Object.isFrozen(PRESENTATION_SLOTS)).toBe(true)
    expect(WEAPON_ASSET_SOURCES).toEqual({
      RARITY: 'rarity',
      DEFAULT: 'default',
      FALLBACK: 'fallback',
    })
    expect(Object.isFrozen(WEAPON_ASSET_SOURCES)).toBe(true)
  })

  it('selects the rarity override over the weapon default', () => {
    const assetManager = createAssetManager([
      ['WEAPON_TEST', 'models/weapons/test.glb', ASSET_TYPES.MODEL],
      ['WEAPON_TEST_RARE', 'models/weapons/test-rare.glb', ASSET_TYPES.MODEL],
      ['TEX_TEST_RARE', 'textures/weapons/test-rare.png', ASSET_TYPES.TEXTURE],
    ])
    const definition = createDefinition({
      rarityAssets: {
        rare: {
          modelAssetId: 'WEAPON_TEST_RARE',
          textureAssetId: 'TEX_TEST_RARE',
        },
      },
    })

    const resolved = resolveWeaponPresentation(definition, {
      rarityId: 'rare',
      assetManager,
    })

    expect(resolved).toEqual({
      weaponId: 'test-gun',
      rarityId: 'rare',
      assets: {
        model: {
          assetId: 'WEAPON_TEST_RARE',
          source: WEAPON_ASSET_SOURCES.RARITY,
          path: '/assets/models/weapons/test-rare.glb',
        },
        texture: {
          assetId: 'TEX_TEST_RARE',
          source: WEAPON_ASSET_SOURCES.RARITY,
          path: '/assets/textures/weapons/test-rare.png',
        },
      },
      usesFallback: false,
    })
    expect(Object.isFrozen(resolved)).toBe(true)
    expect(Object.isFrozen(resolved.assets)).toBe(true)
    expect(Object.isFrozen(resolved.assets.model)).toBe(true)
  })

  it('resolves every slot independently when an override is partial', () => {
    const definition = createDefinition({
      rarityAssets: {
        epic: { textureAssetId: 'TEX_TEST_EPIC' },
      },
    })

    const resolved = resolveWeaponPresentation(definition, {
      rarityId: 'epic',
    })

    expect(resolved.assets.model).toEqual({
      assetId: 'WEAPON_TEST',
      source: WEAPON_ASSET_SOURCES.DEFAULT,
      path: null,
    })
    expect(resolved.assets.texture).toEqual({
      assetId: 'TEX_TEST_EPIC',
      source: WEAPON_ASSET_SOURCES.RARITY,
      path: null,
    })
    expect(resolved.usesFallback).toBe(false)
  })

  it('falls back to the weapon default when the rarity has no override', () => {
    const definition = createDefinition({
      rarityAssets: {
        rare: { textureAssetId: 'TEX_TEST_RARE' },
      },
    })

    const resolved = resolveWeaponPresentation(definition, {
      rarityId: 'common',
    })

    expect(resolved.rarityId).toBe('common')
    expect(resolved.assets.model).toEqual({
      assetId: 'WEAPON_TEST',
      source: WEAPON_ASSET_SOURCES.DEFAULT,
      path: null,
    })
    expect(resolved.assets.texture).toEqual({
      assetId: null,
      source: WEAPON_ASSET_SOURCES.FALLBACK,
      path: null,
    })
    expect(resolved.usesFallback).toBe(true)
  })

  it('skips a declared rarity override missing from the asset manager', () => {
    const assetManager = createAssetManager([
      ['WEAPON_TEST', 'models/weapons/test.glb', ASSET_TYPES.MODEL],
    ])
    const definition = createDefinition({
      rarityAssets: {
        rare: {
          modelAssetId: 'WEAPON_TEST_RARE',
          textureAssetId: 'TEX_TEST_RARE',
        },
      },
    })

    const resolved = resolveWeaponPresentation(definition, {
      rarityId: 'rare',
      assetManager,
    })

    expect(resolved.assets.model).toEqual({
      assetId: 'WEAPON_TEST',
      source: WEAPON_ASSET_SOURCES.DEFAULT,
      path: '/assets/models/weapons/test.glb',
    })
    expect(resolved.assets.texture).toEqual({
      assetId: null,
      source: WEAPON_ASSET_SOURCES.FALLBACK,
      path: null,
    })
    expect(resolved.usesFallback).toBe(true)
  })

  it('falls back completely when neither override nor default is registered', () => {
    const assetManager = createAssetManager()
    const definition = createDefinition({
      rarityAssets: { rare: { modelAssetId: 'WEAPON_TEST_RARE' } },
    })

    const resolved = resolveWeaponPresentation(definition, {
      rarityId: 'rare',
      assetManager,
    })

    expect(resolved.assets.model).toEqual({
      assetId: null,
      source: WEAPON_ASSET_SOURCES.FALLBACK,
      path: null,
    })
    expect(resolved.usesFallback).toBe(true)
  })

  it('ignores an unknown rarity and keeps the weapon defaults', () => {
    const definition = createDefinition({
      rarityAssets: {
        rare: { textureAssetId: 'TEX_TEST_RARE' },
      },
    })

    const resolved = resolveWeaponPresentation(definition, {
      rarityId: 'mythic',
    })

    expect(resolved.rarityId).toBeNull()
    expect(resolved.assets.model).toEqual({
      assetId: 'WEAPON_TEST',
      source: WEAPON_ASSET_SOURCES.DEFAULT,
      path: null,
    })
    expect(resolved.assets.texture).toEqual({
      assetId: null,
      source: WEAPON_ASSET_SOURCES.FALLBACK,
      path: null,
    })
    expect(resolved.usesFallback).toBe(true)
  })

  it('resolves defaults without a rarity and ignores empty asset ids', () => {
    const definition = createDefinition({
      modelAssetId: '',
      rarityAssets: { rare: { textureAssetId: 42 } },
    })

    const resolved = resolveWeaponPresentation(definition, { rarityId: 'rare' })

    expect(resolved.assets.model.source).toBe(WEAPON_ASSET_SOURCES.FALLBACK)
    expect(resolved.assets.texture.source).toBe(WEAPON_ASSET_SOURCES.FALLBACK)
    expect(resolved.usesFallback).toBe(true)

    const noPresentation = resolveWeaponPresentation(null)
    expect(noPresentation).toEqual({
      weaponId: null,
      rarityId: null,
      assets: {
        model: {
          assetId: null,
          source: WEAPON_ASSET_SOURCES.FALLBACK,
          path: null,
        },
        texture: {
          assetId: null,
          source: WEAPON_ASSET_SOURCES.FALLBACK,
          path: null,
        },
      },
      usesFallback: true,
    })
  })

  it('resolves the legacy arsenal defaults and their texture fallback', () => {
    const registry = createWeaponRegistry()
    const pistol = registry.require('pistol')
    const assetManager = createAssetManager([
      ['WEAPON_PISTOL', 'models/weapons/pistol.glb', ASSET_TYPES.MODEL],
    ])

    const resolved = resolveWeaponPresentation(pistol, {
      rarityId: 'legendary',
      assetManager,
    })

    expect(resolved.assets.model).toEqual({
      assetId: 'WEAPON_PISTOL',
      source: WEAPON_ASSET_SOURCES.DEFAULT,
      path: '/assets/models/weapons/pistol.glb',
    })
    expect(resolved.assets.texture.source).toBe(WEAPON_ASSET_SOURCES.FALLBACK)
    expect(resolved.usesFallback).toBe(true)
  })
})
