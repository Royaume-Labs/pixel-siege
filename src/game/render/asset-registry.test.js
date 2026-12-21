import { describe, expect, it } from 'vitest'
import { AssetManager } from './asset-manager.js'
import {
  ASSET_IDS,
  ASSET_PATHS,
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

  it('is idempotent and keeps the path table immutable', () => {
    const assetManager = new AssetManager()

    registerKnownAssets(assetManager)
    expect(() => registerKnownAssets(assetManager)).not.toThrow()
    expect(Object.isFrozen(ASSET_PATHS)).toBe(true)
  })
})
