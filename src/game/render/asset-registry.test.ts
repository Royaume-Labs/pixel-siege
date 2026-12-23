import { describe, expect, it } from 'vitest'
import { CHARACTER_BODIES } from '../data/character-bodies.ts'
import { readFileSync } from 'node:fs'
import { AssetManager } from './asset-manager.ts'
import {
  ASSET_IDS,
  ASSET_PATHS,
  CHARACTER_BODY_MODELS,
  ASSET_TYPES,
  DEFAULT_ASSET_BASE_PATH,
  registerKnownAssets,
} from './asset-registry.ts'

const GLB_PATH = 'public/assets/models/weapons/assault-rifle.glb'

function readGlbJson(path: string) {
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
    expect(json.asset.extras.weapon).toBe('assault-rifle')
    expect(json.asset.extras.rigVersion).toBe(1)
    expect(json.nodes[0].name).toBe('assault-rifle')
    const names = json.nodes.map((node: { name: string }) => node.name)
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
    expect(json.materials.map((m: { name: string }) => m.name).sort()).toEqual([
      'emissive',
      'fabric_olive',
      'glove_dark',
      'metal',
      'painted-metal',
      'polymer',
      'rubber',
    ])
    expect(json.skins).toHaveLength(1)
    expect(json.skins[0].joints).toHaveLength(78)
  })

  it('embeds the first-person and third-person clips on the character rig', () => {
    const clips = json.animations.map((a: { name: string }) => a.name)
    for (const state of [
      'idle',
      'run',
      'sprint',
      'crouch',
      'ads',
      'fire',
      'reload',
      'inspect',
      'equip',
      'unequip',
      'jump',
      'fall',
    ]) {
      expect(clips).toContain(`fp_${state}`)
      expect(clips).toContain(`tp_${state}`)
    }
    expect(clips).toHaveLength(24)
    expect(json.images).toHaveLength(3)
    expect(json.images[0].mimeType).toBe('image/png')
    expect(json.samplers[0].magFilter).toBe(9728)
  })
})
