import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { AssetManager } from '@/game/render/asset-manager'
import { ASSET_IDS, ASSET_PATHS, registerKnownAssets } from '@/game/render/asset-registry'

describe('asset registry', () => {
  it('ships the model of every known asset', () => {
    for (const path of Object.values(ASSET_PATHS)) {
      expect(existsSync(`public/assets/${path}`), path).toBe(true)
    }
  })

  it('registers them once on the asset manager', () => {
    const assetManager = new AssetManager()

    registerKnownAssets(assetManager)

    expect(() => registerKnownAssets(assetManager)).not.toThrow()
    expect(assetManager.getPath(ASSET_IDS.PLAYER_SOLDIER)).toBe('/assets/models/character/player-soldier.glb')
  })
})
