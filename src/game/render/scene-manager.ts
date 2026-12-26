import * as THREE from 'three'

export interface SceneManagerOptions {
  /** Optional scene override used by tests. */
  scene?: THREE.Scene
}

/**
 * Root scene container of the rendering layer.
 *
 * The scene manager owns the `THREE.Scene` graph only: it attaches and detaches
 * render objects. It never disposes geometries, materials or textures, because
 * those resources are shared between instances and owned by the `AssetManager`,
 * the `MaterialManager`, the `ParticlePool` or the `WeatherRenderer`.
 */
export class SceneManager {
  declare scene: THREE.Scene
  declare disposed: boolean
  constructor({ scene = new THREE.Scene() }: SceneManagerOptions = {}) {
    this.scene = scene
    this.disposed = false
  }

  /**
   * Attach a render object to the root scene. Ownership stays with the caller.
   *
   * @param object
   * @returns The attached object.
   */
  add(object: THREE.Object3D): THREE.Object3D {
    this.#assertNotDisposed()

    if (!object || typeof object !== 'object') {
      throw new TypeError('SceneManager.add requires a Three.js object')
    }

    this.scene.add(object)
    return object
  }

  /**
   * Detach a render object from the root scene without disposing it.
   *
   * @param object
   * @returns The detached object.
   */
  remove(object: THREE.Object3D): THREE.Object3D {
    this.#assertNotDisposed()

    if (!object || typeof object !== 'object') {
      throw new TypeError('SceneManager.remove requires a Three.js object')
    }

    this.scene.remove(object)
    return object
  }

  /**
   * Whether the object is currently attached to the root scene.
   *
   * @param object
   */
  has(object: THREE.Object3D): boolean {
    return this.scene.children.includes(object)
  }

  /**
   * Direct children of the root scene, in render order.
   *
   * @returns
   */
  get children(): THREE.Object3D[] {
    return this.scene.children
  }

  /**
   * Detach every child of the root scene without disposing resources.
   */
  clear() {
    this.#assertNotDisposed()

    for (const child of [...this.scene.children]) {
      this.scene.remove(child)
    }
  }

  /**
   * Detach every child and make the manager unusable. Idempotent.
   */
  dispose() {
    if (this.disposed) return

    for (const child of [...this.scene.children]) {
      this.scene.remove(child)
    }

    this.disposed = true
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed scene manager')
    }
  }
}
