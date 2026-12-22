import { describe, expect, it } from 'vitest'
import { CHARACTER_BODIES } from '../data/character-bodies.js'
import { AssetManager } from './asset-manager.js'
import {
  ASSET_IDS,
  ASSET_PATHS,
  CHARACTER_BODY_MODELS,
  registerKnownAssets,
} from './asset-registry.js'

describe('asset registry', () => {
  it('registers the known character asset path on the asset manager', () => {
    const assetManager = new AssetManager()

    registerKnownAssets(assetManager)

    expect(assetManager.has(ASSET_IDS.CHARACTER_BASE)).toBe(true)
    expect(assetManager.getPath(ASSET_IDS.CHARACTER_BASE)).toBe(
      '/assets/models/character/character-base.glb',
    )
    expect(
      assetManager.resolvePath(ASSET_PATHS[ASSET_IDS.CHARACTER_BASE]),
    ).toBe('/assets/models/character/character-base.glb')
  })

  it('maps every character body to a registered model', () => {
    expect(Object.keys(CHARACTER_BODY_MODELS)).toEqual(
      Object.keys(CHARACTER_BODIES),
    )
    for (const assetId of Object.values(CHARACTER_BODY_MODELS)) {
      expect(ASSET_PATHS[assetId]).toBeDefined()
    }
  })

  it('is idempotent and keeps the path table immutable', () => {
    const assetManager = new AssetManager()

    registerKnownAssets(assetManager)
    expect(() => registerKnownAssets(assetManager)).not.toThrow()
    expect(Object.isFrozen(ASSET_PATHS)).toBe(true)
  })
})
