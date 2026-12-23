import * as THREE from 'three'

/**
 * Camera perspective defaults, preserved from the legacy camera.
 */
export const CAMERA_DEFAULTS = Object.freeze({
  fov: 78,
  aspect: 1,
  near: 0.06,
  far: 500,
})

/**
 * View modes the camera layer is prepared for. The gameplay behavior of each
 * mode belongs to the future camera controller, not to this manager.
 */
export const CAMERA_VIEWS = Object.freeze({
  FIRST_PERSON: 'first-person',
  THIRD_PERSON: 'third-person',
})

const VALID_VIEWS = new Set(Object.values(CAMERA_VIEWS))

/**
 * Camera configuration and lifecycle.
 *
 * The manager exposes a perspective camera to the rendering layer and handles
 * its projection updates. It never reads input, never follows a player and
 * never owns gameplay state.
 */
export class CameraManager {
  declare camera: any
  declare disposed: any
  declare viewMode: any
  /**
   * @param {object} [options]
   * @param {number} [options.fov]
   * @param {number} [options.aspect]
   * @param {number} [options.near]
   * @param {number} [options.far]
   * @param {string} [options.viewMode]
   * @param {THREE.PerspectiveCamera} [options.camera] Optional camera override for tests.
   */
  constructor({
    fov = CAMERA_DEFAULTS.fov,
    aspect = CAMERA_DEFAULTS.aspect,
    near = CAMERA_DEFAULTS.near,
    far = CAMERA_DEFAULTS.far,
    viewMode = CAMERA_VIEWS.THIRD_PERSON,
    camera,
  }: { fov?: number; aspect?: number; near?: number; far?: number; viewMode?: string; camera?: THREE.PerspectiveCamera } = {}) {
    this.#validateViewMode(viewMode)

    this.camera = camera ?? new THREE.PerspectiveCamera(fov, aspect, near, far)
    this.viewMode = viewMode
    this.disposed = false
  }

  /**
   * Select the view mode the camera layer prepares for. No movement or
   * positioning is applied here.
   *
   * @param {string} mode One of `CAMERA_VIEWS`.
   */
  setViewMode(mode: string) {
    this.#assertNotDisposed()
    this.#validateViewMode(mode)
    this.viewMode = mode
  }

  /**
   * Update the camera aspect ratio after a viewport change.
   *
   * @param {number} width Positive viewport width.
   * @param {number} height Positive viewport height.
   */
  resize(width: number, height: number) {
    this.#assertNotDisposed()
    if (!(width > 0) || !(height > 0)) {
      throw new RangeError('Camera viewport dimensions must be positive')
    }
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  /**
   * Change the vertical field of view (used later by the sniper zoom).
   *
   * @param {number} fov Positive field of view in degrees.
   */
  setFov(fov: number) {
    this.#assertNotDisposed()
    if (!Number.isFinite(fov) || fov <= 0) {
      throw new RangeError('Camera fov must be a positive finite number')
    }
    this.camera.fov = fov
    this.camera.updateProjectionMatrix()
  }

  /**
   * Detach the camera from any parent and make the manager unusable.
   * Idempotent.
   */
  dispose() {
    if (this.disposed) return
    this.camera.removeFromParent()
    this.disposed = true
  }

  #validateViewMode(mode: string) {
    if (!VALID_VIEWS.has(mode)) {
      throw new RangeError(`Unknown camera view mode: "${mode}"`)
    }
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed camera manager')
    }
  }
}
