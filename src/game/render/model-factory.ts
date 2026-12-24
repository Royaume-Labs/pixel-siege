import type * as THREE from 'three'
import type { AssetManager } from './asset-manager.ts'
import type { GltfResource, ModelLoader } from './model-loader.ts'

export interface ModelInstanceOptions {
  /** Registered asset identifier. */
  id: string
  /** Cloned Three.js object. */
  object: THREE.Object3D
  /** Animation clips of the source model. */
  animations?: THREE.AnimationClip[]
}

export interface ModelFactoryOptions {
  assetManager: Pick<AssetManager, 'has' | 'load'>
  modelLoader: Pick<ModelLoader, 'instantiate'>
}

export interface ModelCreateOptions {
  visible?: boolean
  castShadow?: boolean
  receiveShadow?: boolean
  position?: { x?: number; y?: number; z?: number }
  rotation?: { x?: number; y?: number; z?: number }
  scale?: { x?: number; y?: number; z?: number } | number
}

/** The part of `ModelFactory` the views depend on. */
export type ModelSource = Pick<ModelFactory, 'create'>

interface MeshFlags {
  isMesh: boolean
  isSkinnedMesh: boolean
}

/**
 * One rendered instance of a registered model.
 *
 * The instance owns its cloned scene graph (transforms, visibility, bone
 * instances) but shares geometry, materials and textures with the cached
 * source model. `dispose()` therefore detaches the object without disposing
 * shared resources; the `AssetManager` and `MaterialManager` own those.
 */
export class ModelInstance {
  declare disposed: boolean
  declare animations: THREE.AnimationClip[]
  declare id: string
  declare object: THREE.Object3D
  constructor({ id, object, animations = [] }: ModelInstanceOptions) {
    this.id = id
    this.object = object
    this.animations = animations
    this.disposed = false
  }

  /**
   * Detach the instance from its parent. Idempotent.
   */
  dispose() {
    if (this.disposed) return
    this.object.removeFromParent()
    this.disposed = true
  }
}

/**
 * Bridge between external model assets and game entities.
 *
 * The factory resolves a model identifier, loads it through the
 * `AssetManager`, clones it through the `ModelLoader` and applies rendering
 * configuration (visibility, shadows, initial transform). Entities later
 * receive the resulting `ModelInstance` without importing any loading code.
 */
export class ModelFactory {
  declare disposed: boolean
  declare modelLoader: ModelFactoryOptions['modelLoader']
  declare assetManager: ModelFactoryOptions['assetManager']
  constructor(
    {
      assetManager,
      modelLoader,
    }: ModelFactoryOptions = {} as ModelFactoryOptions,
  ) {
    if (
      !assetManager ||
      typeof assetManager.load !== 'function' ||
      typeof assetManager.has !== 'function'
    ) {
      throw new TypeError('ModelFactory requires an asset manager')
    }
    if (!modelLoader || typeof modelLoader.instantiate !== 'function') {
      throw new TypeError('ModelFactory requires a model loader')
    }
    this.assetManager = assetManager
    this.modelLoader = modelLoader
    this.disposed = false
  }

  /**
   * Whether a model identifier is registered.
   *
   * @param id
   */
  hasModel(id: string): boolean {
    return this.assetManager.has(id)
  }

  /**
   * Load, clone and configure a model instance.
   *
   * @param id Registered asset identifier.
   */
  async create(
    id: string,
    {
      visible = true,
      castShadow = false,
      receiveShadow = false,
      position,
      rotation,
      scale,
    }: ModelCreateOptions = {},
  ): Promise<ModelInstance> {
    this.#assertNotDisposed()
    if (!this.assetManager.has(id)) {
      throw new Error(`Model "${id}" is not registered`)
    }

    const source = await this.assetManager.load(id)
    const { object, animations } = this.modelLoader.instantiate(
      source as GltfResource,
    )

    object.visible = visible
    object.traverse((child: THREE.Object3D & Partial<MeshFlags>) => {
      if (child.isMesh || child.isSkinnedMesh) {
        child.castShadow = castShadow
        child.receiveShadow = receiveShadow
      }
    })
    if (position)
      object.position.set(position.x ?? 0, position.y ?? 0, position.z ?? 0)
    if (rotation)
      object.rotation.set(rotation.x ?? 0, rotation.y ?? 0, rotation.z ?? 0)
    if (scale !== undefined) {
      if (typeof scale === 'number') object.scale.setScalar(scale)
      else object.scale.set(scale.x ?? 1, scale.y ?? 1, scale.z ?? 1)
    }

    return new ModelInstance({ id, object, animations })
  }

  /**
   * Release the factory references. Existing instances are owned by their
   * caller; after `dispose()` the factory refuses new creations. Idempotent.
   */
  dispose() {
    this.disposed = true
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed model factory')
    }
  }
}
