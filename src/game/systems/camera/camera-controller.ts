import {
  PLAYER_DIMENSIONS,
  PLAYER_VIEWS,
} from '../../entities/player/player-state.ts'
import { THIRD_PERSON_CAMERA } from '../../core/constants.ts'
import { CAMERA_DEFAULTS } from '../../render/camera-manager.ts'
import { CAMERA_COLLISION, resolveCameraCollision } from './camera-collision.ts'

/**
 * Legacy camera constants (`updateCamera`). The view-dependent distances come
 * from `THIRD_PERSON_CAMERA` via `CAMERA_COLLISION`; the values here are the
 * first-person, zoom and shake constants with no other owner.
 */
export const CAMERA = Object.freeze({
  /** Legacy base field of view, in degrees (`CAMERA_DEFAULTS.fov`). */
  fov: CAMERA_DEFAULTS.fov,
  zoomInSpeed: 5,
  zoomOutSpeed: 6,
  /** Legacy recoil pitch contribution (`P.recoil * 0.05`). */
  recoilPitchFactor: 0.05,
  /** Legacy shake amplitude (`(Math.random() - 0.5) * shake * 0.35`). */
  shakeAmplitude: 0.35,
  shakeDecay: 2.4,
  shakeThreshold: 0.001,
  /** Distance of the look-at target in front of the head (`fx * 12`). */
  lookAheadDistance: THIRD_PERSON_CAMERA.LOOK_AHEAD,
  /** Shoulder focus factor of the look-at target (`rx * 0.4`). */
  shoulderFocusFactor: THIRD_PERSON_CAMERA.LOOK_SHOULDER_FACTOR,
})

function lerp(from: number, to: number, t: number) {
  return from + (to - from) * t
}

/**
 * Camera controller: first-person and third-person camera poses.
 *
 * It never reads input and never mutates the player: it follows the player
 * transform, view state (`player.viewMode`), pitch/yaw and recoil value, and
 * applies the resulting pose to the camera it drives. The camera is either a
 * `CameraManager` camera (the manager then tracks the active view mode and
 * field of view) or any object exposing `position.set`, `rotation.set`,
 * `rotation.z`, `lookAt` and `fov`. When no camera is attached the pose is
 * still computed and exposed on `pose`.
 *
 * `zoom` is the weapon zoom integration point (1 = none, sniper zoom is
 * `78 / zoom`): the future weapon system sets it, this controller only applies
 * the legacy smoothing in first person.
 */
export class CameraController {
  declare cameraManager: any
  declare camera: any
  declare player: any
  declare shakeY: any
  declare shakeX: any
  declare collision: any
  declare pose: any
  declare disposed: any
  declare view: any
  declare zoomT: any
  declare zoom: any
  declare shake: any
  declare world: null
  declare appliedFov: null
  declare random: () => number
  /**
   * @param {object} [options]
   * @param {import('../../entities/player/player.ts').Player|null} [options.player]
   *   Default player followed by `update(dt)` when no player is passed.
   * @param {{ rayWorld?: Function }|null} [options.world] World used for the
   *   third-person camera collision ray.
   * @param {object|null} [options.camera] Camera object to drive.
   * @param {import('../../render/camera-manager.ts').CameraManager|null} [options.cameraManager]
   *   Manager owning the camera and its view mode.
   * @param {() => number} [options.random] Random source for the camera shake
   *   only (visual, never the gameplay RNG).
   */
  constructor({
    player = null,
    world = null,
    camera = null,
    cameraManager = null,
    random = Math.random,
  }: { player?: import('../../entities/player/player.ts').Player | null; world?: { rayWorld?: Function } | null; camera?: object | null; cameraManager?: import('../../render/camera-manager.ts').CameraManager | null; random?: () => number } = {}) {
    this.player = player
    this.world = world
    this.camera = camera
    this.cameraManager = cameraManager
    this.random = random
    this.shake = 0
    this.shakeX = 0
    this.shakeY = 0
    this.zoom = 1
    this.zoomT = 0
    this.view = PLAYER_VIEWS.THIRD_PERSON
    this.appliedFov = null
    this.disposed = false

    this.pose = {
      view: PLAYER_VIEWS.THIRD_PERSON,
      mode: 'lookAt',
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, order: 'YXZ' },
      lookAt: { x: 0, y: 0, z: 0 },
      roll: 0,
      fov: CAMERA.fov,
    }
    this.collision = {
      distance: CAMERA_COLLISION.maxDistance,
      x: 0,
      y: 0,
      z: 0,
      hit: false,
      t: null,
    }
  }

  /**
   * Attach or replace the camera object driven by this controller.
   *
   * @param {object|null} camera
   */
  setCamera(camera: object | null) {
    this.#assertNotDisposed()
    this.camera = camera
    this.appliedFov = null
  }

  /**
   * Set the camera manager owning the camera and view mode.
   *
   * @param {import('../../render/camera-manager.ts').CameraManager|null} cameraManager
   */
  setCameraManager(cameraManager: import('../../render/camera-manager.ts').CameraManager | null) {
    this.#assertNotDisposed()
    this.cameraManager = cameraManager
    this.appliedFov = null
  }

  /**
   * Set the world used by the third-person collision ray.
   *
   * @param {{ rayWorld?: Function }|null} world
   */
  setWorld(world: { rayWorld?: Function } | null) {
    this.#assertNotDisposed()
    this.world = world
  }

  /**
   * Set the default player followed by `update(dt)`.
   *
   * @param {import('../../entities/player/player.ts').Player|null} player
   */
  setPlayer(player: import('../../entities/player/player.ts').Player | null) {
    this.#assertNotDisposed()
    this.player = player
  }

  /**
   * Weapon zoom integration point (1 = no zoom, 2 = half FOV).
   *
   * @param {number} zoom Positive zoom factor.
   */
  setZoom(zoom: number) {
    this.#assertNotDisposed()
    if (!Number.isFinite(zoom) || zoom <= 0) {
      throw new RangeError('Camera zoom must be a positive finite number')
    }
    this.zoom = zoom
  }

  /**
   * Add camera shake (landing, explosion, hit…). Keeps the strongest active
   * shake, like the legacy `G.shake = Math.max(G.shake, amount)`.
   *
   * @param {number} amount Non-negative shake intensity.
   */
  addShake(amount: number) {
    this.#assertNotDisposed()
    if (!Number.isFinite(amount) || amount < 0) {
      throw new RangeError('Camera shake must be a non-negative finite number')
    }
    this.shake = Math.max(this.shake, amount)
  }

  /**
   * Restore the per-run camera state (shake, zoom smoothing).
   */
  reset() {
    this.shake = 0
    this.shakeX = 0
    this.shakeY = 0
    this.zoom = 1
    this.zoomT = 0
    this.view = PLAYER_VIEWS.THIRD_PERSON
  }

  /**
   * Compute and apply the camera pose for this frame.
   *
   * @param {number} [dt] Clamped frame delta in seconds.
   * @param {import('../../entities/player/player.ts').Player} [player]
   * @returns {object|null} The applied pose, or `null` without a player.
   */
  update(dt: number = 0, player: import('../../entities/player/player.ts').Player = this.player): object | null {
    if (this.disposed || !player) return null

    // Legacy: `G.view === 0 || P.dead` renders in first person.
    const view = player.isFirstPersonView()
      ? PLAYER_VIEWS.FIRST_PERSON
      : PLAYER_VIEWS.THIRD_PERSON
    this.view = view
    this.#syncManagerView(view)

    const camera = this.#resolveCamera()
    let fov = CAMERA.fov
    const zoomActive =
      this.zoom > 1 && view === PLAYER_VIEWS.FIRST_PERSON && player.alive
    if (zoomActive) {
      this.zoomT = Math.min(1, this.zoomT + dt * CAMERA.zoomInSpeed)
      fov = lerp(CAMERA.fov, CAMERA.fov / this.zoom, this.zoomT)
    } else {
      this.zoomT = Math.max(0, this.zoomT - dt * CAMERA.zoomOutSpeed)
    }

    if (this.shake > CAMERA.shakeThreshold) {
      this.shakeX = (this.random() - 0.5) * this.shake * CAMERA.shakeAmplitude
      this.shakeY = (this.random() - 0.5) * this.shake * CAMERA.shakeAmplitude
      this.shake = Math.max(0, this.shake - dt * CAMERA.shakeDecay)
    } else {
      this.shakeX = 0
      this.shakeY = 0
    }

    const pose = this.pose
    pose.view = view
    pose.fov = fov
    pose.roll = 0

    if (view === PLAYER_VIEWS.FIRST_PERSON) {
      const eyeY = player.feetY + PLAYER_DIMENSIONS.eyeHeight
      const px = player.position.x + this.shakeX
      const py = eyeY + this.shakeY
      const pz = player.position.z
      const rx =
        player.pitch +
        player.recoil * CAMERA.recoilPitchFactor +
        this.shakeY * 0.3
      const ry = player.yaw + this.shakeX * 0.3
      const rz = this.shakeX * 0.4

      pose.mode = 'rotation'
      pose.position.x = px
      pose.position.y = py
      pose.position.z = pz
      pose.rotation.x = rx
      pose.rotation.y = ry
      pose.rotation.z = rz
      pose.rotation.order = 'YXZ'
      this.#applyFov(fov)

      if (camera) {
        camera.position.set(px, py, pz)
        camera.rotation.set(rx, ry, rz, 'YXZ')
      }
      return pose
    }

    // Third person: shoulder pivot, backward ray, camera collision.
    const cp = Math.cos(player.pitch)
    const sp = Math.sin(player.pitch)
    const sy = Math.sin(player.yaw)
    const cy = Math.cos(player.yaw)
    const headY = player.feetY + PLAYER_DIMENSIONS.headHeight
    const rx = cy * CAMERA_COLLISION.shoulderOffset
    const rz = -sy * CAMERA_COLLISION.shoulderOffset
    const ox = player.position.x + rx
    const oy = headY
    const oz = player.position.z + rz
    const bx = sy * cp
    const by = -sp
    const bz = cy * cp

    const collision = resolveCameraCollision(
      this.world,
      ox,
      oy,
      oz,
      bx,
      by,
      bz,
      this.collision,
      CAMERA_COLLISION,
    )
    const px = collision.x + this.shakeX
    const py = collision.y + this.shakeY
    const pz = collision.z

    const fx = -sy * cp
    const fy = sp
    const fz = -cy * cp
    const tx =
      player.position.x +
      rx * CAMERA.shoulderFocusFactor +
      fx * CAMERA.lookAheadDistance
    const ty = headY + fy * CAMERA.lookAheadDistance
    const tz =
      player.position.z +
      rz * CAMERA.shoulderFocusFactor +
      fz * CAMERA.lookAheadDistance
    const roll = this.shakeX * 0.4

    pose.mode = 'lookAt'
    pose.position.x = px
    pose.position.y = py
    pose.position.z = pz
    pose.lookAt.x = tx
    pose.lookAt.y = ty
    pose.lookAt.z = tz
    pose.rotation.x = 0
    pose.rotation.y = 0
    pose.rotation.z = roll
    pose.rotation.order = 'YXZ'
    pose.roll = roll
    this.#applyFov(fov)

    if (camera) {
      camera.position.set(px, py, pz)
      camera.lookAt(tx, ty, tz)
      camera.rotation.z += roll
    }
    return pose
  }

  /**
   * Release the camera and world references. Idempotent.
   */
  dispose() {
    if (this.disposed) return
    this.camera = null
    this.cameraManager = null
    this.world = null
    this.player = null
    this.disposed = true
  }

  #resolveCamera() {
    return this.camera ?? this.cameraManager?.camera ?? null
  }

  #syncManagerView(view: any) {
    const manager = this.cameraManager
    if (!manager || typeof manager.setViewMode !== 'function') return
    if (manager.viewMode !== view) manager.setViewMode(view)
  }

  #applyFov(fov: any) {
    const manager = this.cameraManager
    if (manager && typeof manager.setFov === 'function') {
      if (this.appliedFov === fov && manager.camera?.fov === fov) return
      manager.setFov(fov)
      this.appliedFov = fov
      return
    }
    const camera = this.#resolveCamera()
    if (!camera) return
    if (this.appliedFov === fov && camera.fov === fov) return
    camera.fov = fov
    camera.updateProjectionMatrix?.()
    this.appliedFov = fov
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed camera controller')
    }
  }
}
