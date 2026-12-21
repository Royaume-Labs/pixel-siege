import {
  PLAYER_CONSTANTS,
  PLAYER_VIEWS,
  THIRD_PERSON_CAMERA,
} from '../core/constants.js'
import { CAMERA_DEFAULTS } from '../render/camera-manager.js'

/**
 * Positions the camera from the player view state, preserving the legacy
 * `updateCamera` geometry:
 *
 * - first person: camera at the eye (`feetY + 1.64`), rotation `pitch`/`yaw`
 *   in `YXZ` order; also used when the player is dead;
 * - third person: shoulder camera offset `0.75` right of the player, pivot at
 *   `feetY + 1.55`, `4.9` m behind along the view direction, pulled in by the
 *   optional world occlusion ray, looking `12` m ahead of the head.
 *
 * Weapon zoom, recoil and screen shake stay in the combat / FX tasks that own
 * their state. The controller never moves the player.
 */
export class CameraController {
  /**
   * @param {object} dependencies
   * @param {import('../entities/player.js').Player} dependencies.player
   * @param {import('../render/camera-manager.js').CameraManager} dependencies.cameraManager
   * @param {(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxDist: number) => ({ t: number } | null)} [dependencies.rayWorld]
   *   World occlusion ray, returning the distance `t` of the first wall hit.
   */
  constructor({ player, cameraManager, rayWorld = null } = {}) {
    if (!player) {
      throw new TypeError('CameraController requires a player')
    }
    if (
      !cameraManager?.camera ||
      typeof cameraManager.setViewMode !== 'function'
    ) {
      throw new TypeError('CameraController requires a camera manager')
    }
    if (rayWorld !== null && typeof rayWorld !== 'function') {
      throw new TypeError(
        'CameraController rayWorld must be a function or null',
      )
    }
    this.player = player
    this.cameraManager = cameraManager
    this.rayWorld = rayWorld
  }

  /**
   * Place the camera for the current player state.
   *
   * @param {number} [_dt] Frame delta in seconds (unused until zoom and shake land).
   */
  update(_dt = 0) {
    const player = this.player
    const manager = this.cameraManager
    const camera = manager.camera

    const view = player.isFirstPersonView()
      ? PLAYER_VIEWS.FIRST_PERSON
      : PLAYER_VIEWS.THIRD_PERSON
    if (manager.viewMode !== view) {
      manager.setViewMode(view)
    }
    if (camera.fov !== CAMERA_DEFAULTS.fov) {
      manager.setFov(CAMERA_DEFAULTS.fov)
    }

    const eyeY = player.position.y + PLAYER_CONSTANTS.EYE_HEIGHT
    if (view === PLAYER_VIEWS.FIRST_PERSON) {
      camera.position.set(player.position.x, eyeY, player.position.z)
      camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ')
      return
    }

    const cp = Math.cos(player.pitch)
    const sp = Math.sin(player.pitch)
    const sy = Math.sin(player.yaw)
    const cy = Math.cos(player.yaw)
    const headY = player.position.y + THIRD_PERSON_CAMERA.HEAD_HEIGHT

    const rx = cy * THIRD_PERSON_CAMERA.SHOULDER_OFFSET
    const rz = -sy * THIRD_PERSON_CAMERA.SHOULDER_OFFSET
    const ox = player.position.x + rx
    const oz = player.position.z + rz

    // Backward view direction (legacy comment: "direction arrière").
    const bx = sy * cp
    const by = -sp
    const bz = cy * cp
    let distance = THIRD_PERSON_CAMERA.DISTANCE
    if (this.rayWorld) {
      const hit = this.rayWorld(ox, headY, oz, bx, by, bz, distance)
      if (hit) {
        distance = Math.max(
          THIRD_PERSON_CAMERA.MIN_DISTANCE,
          hit.t - THIRD_PERSON_CAMERA.OCCLUSION_MARGIN,
        )
      }
    }

    let cameraX = ox + bx * distance
    let cameraY = headY + by * distance
    const cameraZ = oz + bz * distance
    if (cameraY < THIRD_PERSON_CAMERA.MIN_HEIGHT) {
      cameraY = THIRD_PERSON_CAMERA.MIN_HEIGHT
    }
    camera.position.set(cameraX, cameraY, cameraZ)

    const fx = -sy * cp
    const fy = sp
    const fz = -cy * cp
    const ahead = THIRD_PERSON_CAMERA.LOOK_AHEAD
    camera.lookAt(
      player.position.x +
        rx * THIRD_PERSON_CAMERA.LOOK_SHOULDER_FACTOR +
        fx * ahead,
      headY + fy * ahead,
      player.position.z +
        rz * THIRD_PERSON_CAMERA.LOOK_SHOULDER_FACTOR +
        fz * ahead,
    )
  }
}
