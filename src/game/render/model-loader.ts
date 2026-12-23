import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'

/**
 * Loads GLB/GLTF models and creates independent instances of them.
 *
 * The loader returns the raw glTF resource (`scene` plus `animations`) which
 * the `AssetManager` caches. `instantiate()` clones that resource into an
 * object the render layer owns: geometry and materials stay shared with the
 * cached model, while transforms, bones and animations are instance-specific.
 */
export class ModelLoader {
  declare loader: { loadAsync?: (url: string) => Promise<object>; load?: Function } | GLTFLoader
  /**
   * @param {object} [options]
   * @param {{ loadAsync?: (url: string) => Promise<object>, load?: Function }} [options.loader]
   *   Optional GLTF loader override used by tests.
   */
  constructor({ loader }: { loader?: { loadAsync?: (url: string) => Promise<object>; load?: Function } } = {}) {
    this.loader = loader ?? new GLTFLoader()
  }

  /**
   * Load a GLB or GLTF file asynchronously.
   *
   * @param {string} url
   * @returns {Promise<{ scene: object, animations?: object[] }>}
   */
  async load(url: string): Promise<{ scene: object; animations?: object[] }> {
    if (typeof url !== 'string' || url.length === 0) {
      throw new TypeError('ModelLoader.load requires a non-empty url')
    }

    try {
      if (typeof this.loader.loadAsync === 'function') {
        return await this.loader.loadAsync(url)
      }
      return await new Promise((resolve, reject) => {
        this.loader.load(url, resolve, undefined, reject)
      })
    } catch (cause) {
      const detail = cause?.message ?? String(cause)
      throw new Error(`Failed to load model "${url}": ${detail}`, { cause })
    }
  }

  /**
   * Clone a loaded glTF resource into an independent model instance.
   *
   * `SkeletonUtils.clone` keeps shared geometry and materials by reference
   * and duplicates the scene graph and skeletons, so each instance can be
   * moved, hidden or animated without affecting the cached model or other
   * instances.
   *
   * @param {{ scene: object, animations?: object[] }} gltf
   * @returns {{ object: object, animations: object[] }}
   */
  instantiate(gltf: { scene: object; animations?: object[] }): { object: object; animations: object[] } {
    if (!gltf || !gltf.scene) {
      throw new TypeError('Cannot instantiate a model without a scene')
    }
    return {
      object: cloneSkinned(gltf.scene),
      animations: gltf.animations ?? [],
    }
  }
}
