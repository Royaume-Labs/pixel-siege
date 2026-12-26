import { THIRD_PERSON_CAMERA } from '../../core/constants.ts'
import type { CameraWorld } from './camera-collision.ts'

/**
 * The point the third-person camera turns around, beside and above the
 * shoulder. The line from it along the aim is the line under the crosshair,
 * which the camera and the shots both follow.
 */

export interface ShoulderPivot {
  x: number
  y: number
  z: number
}

/** Room kept between the pivot and a wall beside the player. */
const WALL_GAP = 0.2

function mix(from: number, to: number, t: number) {
  return from + (to - from) * t
}

/**
 * @param world Keeps the pivot on this side of a wall.
 * @param feet Position of the feet.
 * @param yaw Heading of the player.
 * @param aim How far the sights are up, from 0 to 1.
 * @param drop Height lost to a low stance, a roll or a slide.
 */
export function shoulderPivot(
  world: CameraWorld | null,
  feet: ShoulderPivot,
  yaw: number,
  aim: number,
  drop: number,
  out: ShoulderPivot,
): ShoulderPivot {
  const config = THIRD_PERSON_CAMERA
  const height = mix(config.PIVOT_HEIGHT, config.AIM_PIVOT_HEIGHT, aim) - drop
  const side = mix(config.SHOULDER_OFFSET, config.AIM_SHOULDER_OFFSET, aim)
  const rx = Math.cos(yaw)
  const rz = -Math.sin(yaw)
  const y = feet.y + height
  const hit = world?.rayWorld?.(
    feet.x,
    y,
    feet.z,
    rx,
    0,
    rz,
    side + WALL_GAP,
    null,
  )
  const reach = hit ? Math.max(0, hit.t - WALL_GAP) : side
  out.x = feet.x + rx * reach
  out.y = y
  out.z = feet.z + rz * reach
  return out
}
