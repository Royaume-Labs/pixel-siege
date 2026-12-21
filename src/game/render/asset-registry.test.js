import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { AssetManager } from './asset-manager.js'
import {
  ASSET_IDS,
  ASSET_PATHS,
  ASSET_TYPES,
  DEFAULT_ASSET_BASE_PATH,
  registerKnownAssets,
} from './asset-registry.js'

const GLB_PATH = 'public/assets/models/weapons/assault-rifle.glb'

function readGlbJson(path) {
  const buffer = readFileSync(path)
  const jsonLength = buffer.readUInt32LE(12)
  return JSON.parse(buffer.subarray(20, 20 + jsonLength).toString('utf8'))
}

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

describe('asset registry', () => {
  it('exposes the assault rifle asset identifier', () => {
    expect(ASSET_IDS.WEAPON_ASSAULT_RIFLE).toBe('WEAPON_ASSAULT_RIFLE')
  })

  it('keeps identifiers and types frozen', () => {
    expect(Object.isFrozen(ASSET_IDS)).toBe(true)
    expect(Object.isFrozen(ASSET_TYPES)).toBe(true)
    expect(DEFAULT_ASSET_BASE_PATH).toBe('/assets/')
  })
})

describe('assault rifle weapon asset', () => {
  const json = readGlbJson(GLB_PATH)

  it('ships one glb with the root node, groups and material families', () => {
    expect(json.asset.version).toBe('2.0')
    expect(json.nodes[0].name).toBe('assault-rifle')
    const names = json.nodes.map((node) => node.name)
    for (const group of [
      'magazine',
      'bolt',
      'charging_handle',
      'trigger',
      'sight_rear',
      'muzzle',
    ]) {
      expect(names).toContain(`assault-rifle_${group}`)
    }
    expect(json.materials.map((m) => m.name).sort()).toEqual([
      'emissive',
      'metal',
      'painted-metal',
      'polymer',
      'rubber',
    ])
  })

  it('embeds the animation clips and the atlas', () => {
    expect(json.animations.map((a) => a.name)).toEqual([
      'idle',
      'equip',
      'unequip',
      'fire',
      'reload',
      'inspect',
      'tp_idle',
      'tp_equip',
      'tp_unequip',
      'tp_fire',
      'tp_reload',
    ])
    expect(json.images).toHaveLength(1)
    expect(json.images[0].mimeType).toBe('image/png')
    expect(json.samplers[0].magFilter).toBe(9728)
  })
})
