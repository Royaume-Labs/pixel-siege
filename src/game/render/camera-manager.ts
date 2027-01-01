import * as THREE from "three"
import { CAMERA_DEFAULTS } from "@/game/core/constants"

export interface CameraManagerOptions {
  fov?: number
  aspect?: number
  near?: number
  far?: number
  /** Optional camera override for tests. */
  camera?: THREE.PerspectiveCamera
}

/**
 * The perspective camera the rendering layer draws with. It never reads input
 * and never follows a player: `CameraController` poses it.
 */
export class CameraManager {
  declare camera: THREE.PerspectiveCamera
  declare disposed: boolean
  constructor({
    fov = CAMERA_DEFAULTS.fov,
    aspect = CAMERA_DEFAULTS.aspect,
    near = CAMERA_DEFAULTS.near,
    far = CAMERA_DEFAULTS.far,
    camera,
  }: CameraManagerOptions = {}) {
    this.camera = camera ?? new THREE.PerspectiveCamera(fov, aspect, near, far)
    this.disposed = false
  }

  /** Update the camera aspect ratio after a viewport change. */
  resize(width: number, height: number) {
    this.#assertNotDisposed()

    if (!(width > 0) || !(height > 0)) {
      throw new RangeError("Camera viewport dimensions must be positive")
    }

    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  /**
   * Change the vertical field of view in degrees, as the zoom of a weapon asks.
   */
  setFov(fov: number) {
    this.#assertNotDisposed()

    if (!Number.isFinite(fov) || fov <= 0) {
      throw new RangeError("Camera fov must be a positive finite number")
    }

    this.camera.fov = fov
    this.camera.updateProjectionMatrix()
  }

  dispose() {
    if (this.disposed) return

    this.camera.removeFromParent()
    this.disposed = true
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error("Cannot use a disposed camera manager")
    }
  }
}
