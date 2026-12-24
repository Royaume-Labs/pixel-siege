import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { ASSET_IDS } from './asset-registry.ts'
import { AssetManager } from './asset-manager.ts'
import { ModelFactory, ModelInstance } from './model-factory.ts'
import { ModelLoader } from './model-loader.ts'

function createSourceGltf() {
  const scene = new THREE.Group()
  scene.name = 'source'
  const geometry = new THREE.BoxGeometry()
  const material = new THREE.MeshBasicMaterial()
  const mesh = new THREE.Mesh(geometry, material)
  mesh.name = 'body'
  scene.add(mesh)
  return { scene, animations: [new THREE.AnimationClip('idle')] }
}

function createFactory(gltf = createSourceGltf()) {
  const loader = { loadAsync: vi.fn(async () => gltf) }
  const modelLoader = new ModelLoader({ loader })
  const assetManager = new AssetManager({
    loaders: { model: modelLoader },
  })
  assetManager.register(ASSET_IDS.PLAYER_MODEL, 'models/player.glb')
  const factory = new ModelFactory({ assetManager, modelLoader })
  return { factory, assetManager, modelLoader, loader, gltf }
}

describe('ModelFactory', () => {
  it('requires an asset manager and a model loader', () => {
    expect(() => new ModelFactory()).toThrow(TypeError)
    expect(
      () =>
        new ModelFactory({
          // @ts-expect-error: deliberately incomplete asset manager
          assetManager: { load: vi.fn() },
          modelLoader: { instantiate: vi.fn() },
        }),
    ).toThrow(TypeError)
  })

  it('loads, instantiates and configures a model', async () => {
    const { factory } = createFactory()
    const parent = new THREE.Group()

    const instance = await factory.create(ASSET_IDS.PLAYER_MODEL, {
      visible: false,
      castShadow: true,
      receiveShadow: true,
      position: { x: 1, y: 2, z: 3 },
      scale: 2,
    })
    parent.add(instance.object)

    expect(instance).toBeInstanceOf(ModelInstance)
    expect(instance.id).toBe(ASSET_IDS.PLAYER_MODEL)
    expect(instance.animations.map((clip) => clip.name)).toEqual(['idle'])
    expect(instance.object.visible).toBe(false)
    expect(instance.object.position.toArray()).toEqual([1, 2, 3])
    expect(instance.object.scale.toArray()).toEqual([2, 2, 2])
    expect(instance.object.parent).toBe(parent)
    expect(instance.object.children[0].castShadow).toBe(true)
    expect(instance.object.children[0].receiveShadow).toBe(true)
  })

  it('creates isolated instances from the same cached model', async () => {
    const { factory, loader, gltf } = createFactory()

    const first = await factory.create(ASSET_IDS.PLAYER_MODEL)
    const second = await factory.create(ASSET_IDS.PLAYER_MODEL)

    expect(loader.loadAsync).toHaveBeenCalledTimes(1)
    expect(first.object).not.toBe(second.object)
    expect(first.object).not.toBe(gltf.scene)
    expect((first.object.children[0] as THREE.Mesh).geometry).toBe(
      (second.object.children[0] as THREE.Mesh).geometry,
    )
    first.object.position.set(5, 0, 0)
    expect(second.object.position.toArray()).toEqual([0, 0, 0])

    first.dispose()
    first.dispose()
    expect(first.disposed).toBe(true)
    expect(second.disposed).toBe(false)
    expect((second.object.children[0] as THREE.Mesh).geometry).toBeDefined()
  })

  it('rejects unregistered models and propagates loading errors', async () => {
    const { factory } = createFactory()
    expect(factory.hasModel(ASSET_IDS.ENEMY_DRONE)).toBe(false)
    expect(factory.hasModel(ASSET_IDS.PLAYER_MODEL)).toBe(true)

    await expect(factory.create(ASSET_IDS.ENEMY_DRONE)).rejects.toThrow(
      'not registered',
    )

    const failing = createFactory()
    failing.loader.loadAsync.mockRejectedValueOnce(new Error('corrupt file'))
    await expect(
      failing.factory.create(ASSET_IDS.PLAYER_MODEL),
    ).rejects.toThrow('corrupt file')
  })

  it('refuses new instances after dispose', async () => {
    const { factory } = createFactory()

    factory.dispose()
    factory.dispose()

    await expect(factory.create(ASSET_IDS.PLAYER_MODEL)).rejects.toThrow(
      'disposed',
    )
  })
})
