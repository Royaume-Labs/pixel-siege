import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import {
  ASSET_IDS,
  ASSET_TYPES,
  DEFAULT_ASSET_BASE_PATH,
} from './asset-registry.ts'
import { AssetManager, resolveAssetPath } from './asset-manager.ts'

function createLoader(overrides = {}) {
  return { load: vi.fn(async (url) => ({ url })), ...overrides }
}

describe('resolveAssetPath', () => {
  it('resolves relative paths against the base path', () => {
    expect(resolveAssetPath('models/player.glb')).toBe(
      `${DEFAULT_ASSET_BASE_PATH}models/player.glb`,
    )
    expect(resolveAssetPath('models/player.glb', '/game-assets')).toBe(
      '/game-assets/models/player.glb',
    )
    expect(resolveAssetPath('/assets/player.glb', '/ignored/')).toBe(
      '/assets/player.glb',
    )
    expect(resolveAssetPath('https://cdn.test/a.glb', '/ignored/')).toBe(
      'https://cdn.test/a.glb',
    )
    expect(() => resolveAssetPath('')).toThrow(TypeError)
  })
})

describe('AssetManager', () => {
  it('registers identifiers and resolves their paths', () => {
    const manager = new AssetManager({ basePath: '/assets/' })

    expect(manager.ids()).toEqual([])
    manager.register(ASSET_IDS.PLAYER_MODEL, 'models/player.glb')
    manager.register(ASSET_IDS.ENVIRONMENT_CRATE, 'textures/crate.png', {
      type: ASSET_TYPES.TEXTURE,
    })

    expect(manager.has(ASSET_IDS.PLAYER_MODEL)).toBe(true)
    expect(manager.has(ASSET_IDS.ENEMY_DRONE)).toBe(false)
    expect(manager.ids()).toEqual([
      ASSET_IDS.PLAYER_MODEL,
      ASSET_IDS.ENVIRONMENT_CRATE,
    ])
    expect(manager.getPath(ASSET_IDS.PLAYER_MODEL)).toBe(
      '/assets/models/player.glb',
    )
    expect(manager.resolvePath('models/crate.glb')).toBe(
      '/assets/models/crate.glb',
    )
    expect(() => manager.register(ASSET_IDS.PLAYER_MODEL, 'other.glb')).toThrow(
      'already registered',
    )
    expect(() => manager.getPath('MISSING')).toThrow('Unknown asset id')
    expect(() => manager.register('', 'a.glb')).toThrow(TypeError)
  })

  it('loads cached assets once and exposes them', async () => {
    const loader = createLoader()
    const manager = new AssetManager({ loaders: { model: loader } })
    manager.register(ASSET_IDS.WEAPON_PISTOL, 'models/pistol.glb')

    expect(manager.get(ASSET_IDS.WEAPON_PISTOL)).toBeUndefined()

    const first = await manager.load(ASSET_IDS.WEAPON_PISTOL)
    const second = await manager.load(ASSET_IDS.WEAPON_PISTOL)

    expect(first).toEqual({ url: '/assets/models/pistol.glb' })
    expect(second).toBe(first)
    expect(loader.load).toHaveBeenCalledTimes(1)
    expect(manager.isLoaded(ASSET_IDS.WEAPON_PISTOL)).toBe(true)
    expect(manager.get(ASSET_IDS.WEAPON_PISTOL)).toBe(first)
  })

  it('prevents duplicate simultaneous loads', async () => {
    let resolveLoad
    const loader = {
      load: vi.fn(
        () =>
          new Promise((resolve) => {
            resolveLoad = resolve
          }),
      ),
    }
    const manager = new AssetManager({ loaders: { model: loader } })
    manager.register(ASSET_IDS.PLAYER_MODEL, 'models/player.glb')

    const first = manager.load(ASSET_IDS.PLAYER_MODEL)
    const second = manager.load(ASSET_IDS.PLAYER_MODEL)

    expect(second).toBe(first)
    expect(manager.isLoading(ASSET_IDS.PLAYER_MODEL)).toBe(true)
    expect(loader.load).toHaveBeenCalledTimes(1)

    resolveLoad!({ scene: {} })
    await first

    expect(manager.isLoading(ASSET_IDS.PLAYER_MODEL)).toBe(false)
    expect(manager.isLoaded(ASSET_IDS.PLAYER_MODEL)).toBe(true)
    expect(await manager.load(ASSET_IDS.PLAYER_MODEL)).toEqual({ scene: {} })
    expect(loader.load).toHaveBeenCalledTimes(1)
  })

  it('keeps unknown identifiers and missing loaders explicit', async () => {
    const manager = new AssetManager({ loaders: {} })
    manager.register(ASSET_IDS.PLAYER_MODEL, 'models/player.glb', {
      type: 'texture',
    })

    await expect(manager.load('UNKNOWN')).rejects.toThrow(
      'Unknown asset id: "UNKNOWN"',
    )
    await expect(manager.load(ASSET_IDS.PLAYER_MODEL)).rejects.toThrow(
      'No loader registered for asset type "texture"',
    )
  })

  it('reports loading failures and allows a retry', async () => {
    const loader = {
      load: vi
        .fn()
        .mockRejectedValueOnce(new Error('404 not found'))
        .mockResolvedValueOnce({ scene: 'loaded' }),
    }
    const manager = new AssetManager({ loaders: { model: loader } })
    manager.register(ASSET_IDS.ENEMY_GRUNT, 'models/grunt.glb')

    await expect(manager.load(ASSET_IDS.ENEMY_GRUNT)).rejects.toThrow(
      'Failed to load asset "ENEMY_GRUNT" from "/assets/models/grunt.glb": 404 not found',
    )
    expect(manager.isLoading(ASSET_IDS.ENEMY_GRUNT)).toBe(false)
    expect(manager.isLoaded(ASSET_IDS.ENEMY_GRUNT)).toBe(false)

    await expect(manager.load(ASSET_IDS.ENEMY_GRUNT)).resolves.toEqual({
      scene: 'loaded',
    })
    expect(loader.load).toHaveBeenCalledTimes(2)
  })

  it('supports loaders exposing loadAsync and loadAll', async () => {
    const loader = { loadAsync: vi.fn(async (url) => `asset:${url}`) }
    const manager = new AssetManager({ loaders: { texture: loader } })
    manager.register('A', 'a.png', { type: ASSET_TYPES.TEXTURE })
    manager.register('B', 'b.png', { type: ASSET_TYPES.TEXTURE })

    await expect(manager.loadAll(['A', 'B'])).resolves.toEqual([
      'asset:/assets/a.png',
      'asset:/assets/b.png',
    ])
    expect(loader.loadAsync).toHaveBeenCalledTimes(2)
  })

  it('prefers loadAsync when a Three.js loader exposes both entry points', async () => {
    const gltf = { scene: new THREE.Group() }
    const loader = {
      load: vi.fn((url: string, onLoad?: (asset: unknown) => void) =>
        onLoad!(gltf),
      ),
      loadAsync: vi.fn(async () => gltf),
    }
    const manager = new AssetManager({ loaders: { model: loader } })
    manager.register(ASSET_IDS.PLAYER_MODEL, 'models/player.glb')

    await expect(manager.load(ASSET_IDS.PLAYER_MODEL)).resolves.toBe(gltf)
    expect(loader.loadAsync).toHaveBeenCalledWith('/assets/models/player.glb')
    expect(loader.load).not.toHaveBeenCalled()
  })

  it('releases the geometry, materials and textures of a glTF source', async () => {
    const texture = new THREE.DataTexture(new Uint8Array(4), 1, 1)
    const geometry = new THREE.BoxGeometry()
    const material = new THREE.MeshLambertMaterial({ map: texture })
    const scene = new THREE.Group()
    scene.add(new THREE.Mesh(geometry, material))
    const gltf = { scene, animations: [] }
    const manager = new AssetManager({
      loaders: { model: { loadAsync: vi.fn(async () => gltf) } },
    })
    manager.register(ASSET_IDS.ENEMY_GRUNT, 'models/grunt.glb')
    await manager.load(ASSET_IDS.ENEMY_GRUNT)

    const geometryDispose = vi.spyOn(geometry, 'dispose')
    const materialDispose = vi.spyOn(material, 'dispose')
    const textureDispose = vi.spyOn(texture, 'dispose')

    expect(manager.unload(ASSET_IDS.ENEMY_GRUNT)).toBe(true)
    expect(geometryDispose).toHaveBeenCalledTimes(1)
    expect(materialDispose).toHaveBeenCalledTimes(1)
    expect(textureDispose).toHaveBeenCalledTimes(1)
  })

  it('unloads cached resources and can unregister identifiers', async () => {
    const asset = { dispose: vi.fn() }
    const loader = { load: vi.fn(async () => asset) }
    const manager = new AssetManager({ loaders: { model: loader } })
    manager.register(ASSET_IDS.ENVIRONMENT_BARREL, 'models/barrel.glb')

    await manager.load(ASSET_IDS.ENVIRONMENT_BARREL)
    expect(manager.unload('UNKNOWN')).toBe(false)
    expect(manager.unload(ASSET_IDS.ENVIRONMENT_BARREL)).toBe(true)

    expect(asset.dispose).toHaveBeenCalledTimes(1)
    expect(manager.isLoaded(ASSET_IDS.ENVIRONMENT_BARREL)).toBe(false)
    expect(manager.has(ASSET_IDS.ENVIRONMENT_BARREL)).toBe(true)

    await manager.load(ASSET_IDS.ENVIRONMENT_BARREL)
    expect(manager.unregister(ASSET_IDS.ENVIRONMENT_BARREL)).toBe(true)
    expect(manager.has(ASSET_IDS.ENVIRONMENT_BARREL)).toBe(false)
    expect(asset.dispose).toHaveBeenCalledTimes(2)
  })

  it('disposes every cached resource and becomes unusable', async () => {
    const asset = { dispose: vi.fn() }
    const manager = new AssetManager({
      loaders: { model: { load: vi.fn(async () => asset) } },
    })
    manager.register(ASSET_IDS.WEAPON_ROCKET, 'models/rocket.glb')
    await manager.load(ASSET_IDS.WEAPON_ROCKET)

    manager.dispose()
    manager.dispose()

    expect(asset.dispose).toHaveBeenCalledTimes(1)
    expect(manager.get(ASSET_IDS.WEAPON_ROCKET)).toBeUndefined()
    expect(manager.ids()).toEqual([])
    expect(manager.disposed).toBe(true)
    await expect(manager.load(ASSET_IDS.WEAPON_ROCKET)).rejects.toThrow(
      'disposed',
    )
    expect(() => manager.register('X', 'x.glb')).toThrow('disposed')
  })

  it('rejects invalid loaders', () => {
    const manager = new AssetManager()

    expect(() => manager.setLoader('model', {})).toThrow(TypeError)
    // @ts-expect-error: deliberately invalid input
    expect(() => manager.setLoader('model', null)).toThrow(TypeError)
    const loader = createLoader()
    manager.setLoader('model', loader)
    expect(manager.loaders.get('model')).toBe(loader)
  })
})

describe('asset path validation', () => {
  it('rejects traversal and backslashes, naming the path', () => {
    for (const path of [
      '../secret.glb',
      'models/../../a.glb',
      'models\\a.glb',
    ]) {
      expect(() => resolveAssetPath(path)).toThrow(
        `Invalid asset path: "${path}"`,
      )
    }
    expect(resolveAssetPath('models/a..b.glb')).toBe('/assets/models/a..b.glb')
  })
})
