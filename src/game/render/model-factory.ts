/**
 * One rendered instance of a registered model.
 *
 * The instance owns its cloned scene graph (transforms, visibility, bone
 * instances) but shares geometry, materials and textures with the cached
 * source model. `dispose()` therefore detaches the object without disposing
 * shared resources; the `AssetManager` and `MaterialManager` own those.
 */
export class ModelInstance {
  declare disposed: any
  declare animations: any
  declare id: any
  declare object: Object3D<Object3DEventMap>
  /**
   * @param {object} options
   * @param {string} options.id Registered asset identifier.
   * @param {object} options.object Cloned Three.js object.
   * @param {object[]} [options.animations] Animation clips of the source model.
   */
  constructor({ id, object, animations = [] }: { id: string; object: object; animations?: object[] }) {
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
  declare modelLoader: { instantiate: Function }
  declare assetManager: { has: Function; load: Function }
  /**
   * @param {object} dependencies
   * @param {{ has: Function, load: Function }} dependencies.assetManager
   * @param {{ instantiate: Function }} dependencies.modelLoader
   */
  constructor({ assetManager, modelLoader }: { assetManager: { has: Function; load: Function }; modelLoader: { instantiate: Function } } = {}) {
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
   * @param {string} id
   * @returns {boolean}
   */
  hasModel(id: string): boolean {
    return this.assetManager.has(id)
  }

  /**
   * Load, clone and configure a model instance.
   *
   * @param {string} id Registered asset identifier.
   * @param {object} [options]
   * @param {boolean} [options.visible]
   * @param {boolean} [options.castShadow]
   * @param {boolean} [options.receiveShadow]
   * @param {{ x?: number, y?: number, z?: number }} [options.position]
   * @param {{ x?: number, y?: number, z?: number }} [options.rotation]
   * @param {{ x?: number, y?: number, z?: number } | number} [options.scale]
   * @returns {Promise<ModelInstance>}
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
    }: { visible?: boolean; castShadow?: boolean; receiveShadow?: boolean; position?: { x?: number; y?: number; z?: number }; rotation?: { x?: number; y?: number; z?: number }; scale?: { x?: number; y?: number; z?: number } | number } = {},
  ): Promise<ModelInstance> {
    this.#assertNotDisposed()
    if (!this.assetManager.has(id)) {
      throw new Error(`Model "${id}" is not registered`)
    }

    const source = await this.assetManager.load(id)
    const { object, animations } = this.modelLoader.instantiate(source)

    object.visible = visible
    object.traverse((child: { isMesh: any; isSkinnedMesh: any; castShadow: boolean; receiveShadow: boolean }) => {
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
