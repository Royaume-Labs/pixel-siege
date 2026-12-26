import {
  PLAYER_DIMENSIONS,
  PLAYER_MOVEMENT,
  PLAYER_VIEWS,
} from '../../entities/player/player-state.ts'
import { THIRD_PERSON_CAMERA } from '../../core/constants.ts'
import { CAMERA_DEFAULTS } from '../../render/camera-manager.ts'
import { CAMERA_COLLISION, resolveCameraCollision } from './camera-collision.ts'
import { shoulderPivot } from './third-person-framing.ts'
import { HeadBob } from './head-bob.ts'
import type { ShoulderPivot } from './third-person-framing.ts'
import type { CameraCollisionResult, CameraWorld } from './camera-collision.ts'
import type { CameraManager } from '../../render/camera-manager.ts'
import type { Player, PlayerView } from '../../entities/player/player.ts'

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
  /** Degrees added to the field of view while sprinting. */
  sprintFov: 7,
  sprintFovRate: 8,
  /** Eye drop, in metres, at the middle of a roll or a side slide. */
  rollDip: 0.75,
  slideDip: 0.55,
  /** Eye drop, in metres, of the low stances. */
  stanceDrop: { crouched: 0.5, prone: 1.2 } as Record<string, number>,
  stanceRate: 10,
  /** Third person drops less: the whole body is in frame. */
  thirdPersonDipFactor: 0.4,
  rollNod: 0.12,
  slideTilt: 0.1,
  /** Degrees added to the field of view during a slide. */
  slideFov: 9,
  /** Radians of lean per metre per second of sideways speed. */
  strafeTilt: 0.004,
  /** Share of the head bob kept behind the shoulder, and with sights up. */
  thirdPersonBobFactor: 0.6,
  aimBobFactor: 0.2,
  /** Kerbs and stairs are smoothed out of the eye height, up to this step. */
  stepSmoothingLimit: 0.6,
  stepSmoothingRate: 18,
  /** Distance of the look-at target in front of the camera. */
  lookAheadDistance: THIRD_PERSON_CAMERA.LOOK_AHEAD,
})

function lerp(from: number, to: number, t: number) {
  return from + (to - from) * t
}

/** The part of a camera the controller drives. */
export interface ControllableCamera {
  position: { set(x: number, y: number, z: number): unknown }
  rotation: {
    z: number
    set(x: number, y: number, z: number, order?: 'YXZ'): unknown
  }
  lookAt(x: number, y: number, z: number): unknown
  fov: number
  updateProjectionMatrix?(): void
}

export interface CameraPose {
  view: PlayerView
  mode: 'lookAt' | 'rotation'
  position: { x: number; y: number; z: number }
  rotation: { x: number; y: number; z: number; order: 'YXZ' }
  lookAt: { x: number; y: number; z: number }
  roll: number
  fov: number
}

export interface CameraControllerOptions {
  player?: Player | null
  world?: CameraWorld | null
  camera?: ControllableCamera | null
  cameraManager?: CameraManager | null
  random?: () => number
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
 * the legacy smoothing, and in third person also brings the camera in over the
 * shoulder.
 */
export class CameraController {
  declare cameraManager: CameraManager | null
  declare camera: ControllableCamera | null
  declare player: Player | null
  declare shakeY: number
  declare shakeX: number
  declare collision: CameraCollisionResult
  declare pose: CameraPose
  declare disposed: boolean
  declare view: PlayerView
  declare zoomT: number
  declare zoom: number
  /** How far the third-person camera is in its aiming pose, from 0 to 1. */
  declare aimT: number
  declare pivot: ShoulderPivot
  declare shake: number
  /** Field of view without zoom, in degrees. */
  declare fov: number
  /** Multiplier of every shake, 0 disables them. */
  declare shakeScale: number
  /** The player's choice: the head moves with the steps. */
  declare headBob: boolean
  declare bob: HeadBob
  declare world: CameraWorld | null
  declare appliedFov: number | null
  /** Smoothed height of the feet the camera follows, `null` before a frame. */
  declare eyeBase: number | null
  declare sprintBlend: number
  declare stanceDrop: number
  declare random: () => number
  /**
   * @param [options.player]
   *   Default player followed by `update(dt)` when no player is passed.
   * @param [options.world] World used for the
   *   third-person camera collision ray.
   * @param [options.camera] Camera object to drive.
   * @param [options.cameraManager]
   *   Manager owning the camera and its view mode.
   * @param [options.random] Random source for the camera shake
   *   only (visual, never the gameplay RNG).
   */
  constructor({
    player = null,
    world = null,
    camera = null,
    cameraManager = null,
    random = Math.random,
  }: CameraControllerOptions = {}) {
    this.player = player
    this.world = world
    this.camera = camera
    this.cameraManager = cameraManager
    this.random = random
    this.fov = CAMERA.fov
    this.shakeScale = 1
    this.headBob = true
    this.bob = new HeadBob()
    this.shake = 0
    this.shakeX = 0
    this.shakeY = 0
    this.zoom = 1
    this.zoomT = 0
    this.aimT = 0
    this.pivot = { x: 0, y: 0, z: 0 }
    this.view = PLAYER_VIEWS.THIRD_PERSON
    this.appliedFov = null
    this.eyeBase = null
    this.sprintBlend = 0
    this.stanceDrop = 0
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
   */
  setCamera(camera: ControllableCamera | null) {
    this.#assertNotDisposed()
    this.camera = camera
    this.appliedFov = null
  }

  /**
   * Set the camera manager owning the camera and view mode.
   *
   */
  setCameraManager(cameraManager: CameraManager | null) {
    this.#assertNotDisposed()
    this.cameraManager = cameraManager
    this.appliedFov = null
  }

  /**
   * Set the world used by the third-person collision ray.
   *
   */
  setWorld(world: CameraWorld | null) {
    this.#assertNotDisposed()
    this.world = world
  }

  /**
   * Set the default player followed by `update(dt)`.
   *
   */
  setPlayer(player: Player | null) {
    this.#assertNotDisposed()
    this.player = player
  }

  /**
   * Weapon zoom integration point (1 = no zoom, 2 = half FOV).
   *
   * @param zoom Positive zoom factor.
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
   * @param amount Non-negative shake intensity.
   */
  addShake(amount: number) {
    this.#assertNotDisposed()
    if (!Number.isFinite(amount) || amount < 0) {
      throw new RangeError('Camera shake must be a non-negative finite number')
    }
    this.shake = Math.max(this.shake, amount * this.shakeScale)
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
    this.aimT = 0
    this.eyeBase = null
    this.sprintBlend = 0
    this.stanceDrop = 0
    this.bob.reset()
    this.view = PLAYER_VIEWS.THIRD_PERSON
  }

  /**
   * Compute and apply the camera pose for this frame.
   *
   * @param [dt] Clamped frame delta in seconds.
   * @returns The applied pose, or `null` without a player.
   */
  update(dt = 0, player: Player | null = this.player): CameraPose | null {
    if (this.disposed || !player) return null

    // Legacy: `G.view === 0 || P.dead` renders in first person.
    const view = player.isFirstPersonView()
      ? PLAYER_VIEWS.FIRST_PERSON
      : PLAYER_VIEWS.THIRD_PERSON
    this.view = view
    this.#syncManagerView(view)

    const camera = this.#resolveCamera()
    let fov: number = this.fov
    const firstPerson = view === PLAYER_VIEWS.FIRST_PERSON
    const zoomActive = this.zoom > 1 && player.alive
    if (zoomActive) {
      this.zoomT = Math.min(1, this.zoomT + dt * CAMERA.zoomInSpeed)
      const zoom = firstPerson
        ? this.zoom
        : Math.min(this.zoom, THIRD_PERSON_CAMERA.AIM_MAX_ZOOM)
      fov = lerp(this.fov, this.fov / zoom, this.zoomT)
    } else {
      this.zoomT = Math.max(0, this.zoomT - dt * CAMERA.zoomOutSpeed)
    }
    this.aimT = zoomActive
      ? Math.min(1, this.aimT + dt * CAMERA.zoomInSpeed)
      : Math.max(0, this.aimT - dt * CAMERA.zoomOutSpeed)

    const sprinting = player.movement.sprinting && player.alive ? 1 : 0
    this.sprintBlend = lerp(
      this.sprintBlend,
      sprinting,
      Math.min(1, dt * CAMERA.sprintFovRate),
    )
    fov += this.sprintBlend * CAMERA.sprintFov

    const feetY = this.#followFeet(dt, player)
    const evade = player.alive ? player.movement.evade : null
    const arc = evade ? Math.sin((evade.time / evade.duration) * Math.PI) : 0
    const rolling = evade?.kind.startsWith('roll') ?? false
    // A slide goes down fast, stays low and rises at the end.
    const low = evade
      ? Math.min(
          1,
          (evade.time / evade.duration) * 7,
          (1 - evade.time / evade.duration) * 4,
        )
      : 0
    const stance = player.alive ? (CAMERA.stanceDrop[player.posture] ?? 0) : 0
    this.stanceDrop = lerp(
      this.stanceDrop,
      stance,
      Math.min(1, dt * CAMERA.stanceRate),
    )
    const dip =
      this.stanceDrop + (rolling ? arc * CAMERA.rollDip : low * CAMERA.slideDip)
    if (!rolling) fov += low * CAMERA.slideFov
    const nod = rolling ? arc * CAMERA.rollNod : 0
    const velocity = player.movement.velocity
    const side = velocity
      ? velocity.x * Math.cos(player.yaw) - velocity.z * Math.sin(player.yaw)
      : 0
    const lean = evade?.kind === 'slide-left' ? 1 : -1
    const tilt =
      (evade && !rolling ? low * CAMERA.slideTilt * lean : 0) -
      side * CAMERA.strafeTilt

    if (this.shake > CAMERA.shakeThreshold) {
      this.shakeX = (this.random() - 0.5) * this.shake * CAMERA.shakeAmplitude
      this.shakeY = (this.random() - 0.5) * this.shake * CAMERA.shakeAmplitude
      this.shake = Math.max(0, this.shake - dt * CAMERA.shakeDecay)
    } else {
      this.shakeX = 0
      this.shakeY = 0
    }

    const walking = player.alive && player.grounded && !evade
    this.bob.update(
      dt,
      walking && velocity ? Math.hypot(velocity.x, velocity.z) : 0,
      PLAYER_MOVEMENT.baseSpeed,
    )
    const bobShare = this.headBob
      ? lerp(1, CAMERA.aimBobFactor, this.aimT) *
        (view === PLAYER_VIEWS.FIRST_PERSON ? 1 : CAMERA.thirdPersonBobFactor)
      : 0
    const bobX = Math.cos(player.yaw) * this.bob.side * bobShare
    const bobY = this.bob.lift * bobShare
    const bobZ = -Math.sin(player.yaw) * this.bob.side * bobShare
    const bobRoll = this.bob.roll * bobShare

    const pose = this.pose
    pose.view = view
    pose.fov = fov
    pose.roll = 0

    if (view === PLAYER_VIEWS.FIRST_PERSON) {
      const eyeY = feetY + PLAYER_DIMENSIONS.eyeHeight - dip
      const px = player.position.x + this.shakeX + bobX
      const py = eyeY + this.shakeY + bobY
      const pz = player.position.z + bobZ
      const jolt = player.recoil * CAMERA.recoilPitchFactor
      const rx =
        player.pitch + jolt * (player.recoilUp ?? 1) + this.shakeY * 0.3 - nod
      const ry =
        player.yaw + jolt * (player.recoilSide ?? 0) + this.shakeX * 0.3
      const rz = this.shakeX * 0.4 + tilt + bobRoll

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
    const {
      x: ox,
      y: oy,
      z: oz,
    } = shoulderPivot(
      this.world,
      { x: player.position.x, y: feetY, z: player.position.z },
      player.yaw,
      this.aimT,
      dip * CAMERA.thirdPersonDipFactor,
      this.pivot,
    )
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
      {
        ...CAMERA_COLLISION,
        maxDistance: lerp(
          CAMERA_COLLISION.maxDistance,
          THIRD_PERSON_CAMERA.AIM_DISTANCE,
          this.aimT,
        ),
      },
    )
    const px = collision.x + this.shakeX + bobX
    const py = collision.y + this.shakeY + bobY
    const pz = collision.z + bobZ

    // Parallel to the aim: the screen centre stays on the line of the pivot.
    const ahead = CAMERA.lookAheadDistance
    const tx = px - bx * ahead
    const ty = py - by * ahead
    const tz = pz - bz * ahead
    const roll = this.shakeX * 0.4 + bobRoll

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

  // Only steps are smoothed: jumps and falls are followed at once.
  #followFeet(dt: number, player: Player) {
    const last = this.eyeBase
    const gap = last === null ? 0 : player.feetY - last
    this.eyeBase =
      last === null ||
      !player.grounded ||
      Math.abs(gap) > CAMERA.stepSmoothingLimit
        ? player.feetY
        : last + gap * Math.min(1, dt * CAMERA.stepSmoothingRate)
    return this.eyeBase
  }

  #resolveCamera() {
    return this.camera ?? this.cameraManager?.camera ?? null
  }

  #syncManagerView(view: PlayerView) {
    const manager = this.cameraManager
    if (!manager || typeof manager.setViewMode !== 'function') return
    if (manager.viewMode !== view) manager.setViewMode(view)
  }

  #applyFov(fov: number) {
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
