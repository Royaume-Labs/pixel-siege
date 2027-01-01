import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js"

import type * as THREE from "three"

/** A loaded glTF resource, as cached by the `AssetManager`. */
export interface GltfResource {
  scene: THREE.Object3D
  animations?: THREE.AnimationClip[]
}

/** The part of `GLTFLoader` this loader drives. */
export interface GltfLoading {
  loadAsync?(url: string): Promise<GltfResource>
  load?(url: string, onLoad: (gltf: GltfResource) => void, onProgress: undefined, onError: (error: unknown) => void): void
}

export interface ModelLoaderOptions {
  /** Optional GLTF loader override used by tests. */
  loader?: GltfLoading
}

/**
 * An independent copy of a model, given its object and its clips: geometry
 * and materials stay shared with the model, the graph, bones and transforms
 * are the copy's own. What every view makes its shown copies with.
 */
export const instanceOf = ({ object, animations = [] }: { object: THREE.Object3D; animations?: THREE.AnimationClip[] }) => ({
  object: cloneSkinned(object),
  animations,
})

/**
 * Loads GLB/GLTF models and creates independent instances of them.
 *
 * The loader returns the raw glTF resource (`scene` plus `animations`) which
 * the `AssetManager` caches. `instantiate()` clones that resource into an
 * object the render layer owns: geometry and materials stay shared with the
 * cached model, while transforms, bones and animations are instance-specific.
 */
export class ModelLoader {
  declare loader: GltfLoading
  constructor({ loader }: ModelLoaderOptions = {}) {
    this.loader = loader ?? new GLTFLoader()
  }

  /**
   * Load a GLB or GLTF file asynchronously.
   *
   * @param url
   */
  async load(url: string): Promise<GltfResource> {
    if (typeof url !== "string" || url.length === 0) {
      throw new TypeError("ModelLoader.load requires a non-empty url")
    }

    try {
      if (typeof this.loader.loadAsync === "function") {
        return await this.loader.loadAsync(url)
      }

      const { load } = this.loader
      if (!load) throw new TypeError("The loader of the models can load nothing")

      return await new Promise((resolve, reject) => {
        load(url, resolve, undefined, reject)
      })
    } catch (cause) {
      const detail = (cause as Error | undefined)?.message ?? String(cause)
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
   */
  instantiate(gltf: GltfResource): {
    object: THREE.Object3D
    animations: THREE.AnimationClip[]
  } {
    if (!gltf || !gltf.scene) {
      throw new TypeError("Cannot instantiate a model without a scene")
    }

    return instanceOf({ object: gltf.scene, animations: gltf.animations })
  }
}
