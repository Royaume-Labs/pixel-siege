import { THIRD_PERSON_CAMERA } from '../../core/constants.ts'

/**
 * Keeps the third-person camera out of the walls: one ray from the shoulder
 * backwards, through `World.rayWorld()`.
 */
export const CAMERA_COLLISION = Object.freeze({
  /** Shoulder pivot lateral offset. */
  shoulderOffset: THIRD_PERSON_CAMERA.SHOULDER_OFFSET,
  /** Maximum third-person distance, from the hip. */
  maxDistance: THIRD_PERSON_CAMERA.DISTANCE,
  /** Closest the camera comes to the shoulder. */
  minDistance: THIRD_PERSON_CAMERA.MIN_DISTANCE,
  /** Gap kept in front of a wall. */
  margin: THIRD_PERSON_CAMERA.OCCLUSION_MARGIN,
  /** Lowest height of the camera. */
  floorY: THIRD_PERSON_CAMERA.MIN_HEIGHT,
})

/** The ray query of `World` the camera needs. */
export interface CameraWorld {
  rayWorld?(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxT: number, skipCollider: null): { t: number } | null
}

export interface CameraCollisionResult {
  distance: number
  x: number
  y: number
  z: number
  hit: boolean
  t: number | null
}

export type CameraCollisionOptions = Record<keyof typeof CAMERA_COLLISION, number>

/**
 * Resolve the third-person camera position along the backward ray.
 *
 * @param world World collision owner.
 * @param ox Ray origin X (shoulder pivot).
 * @param oy Ray origin Y (head height).
 * @param oz Ray origin Z (shoulder pivot).
 * @param bx Backward direction X.
 * @param by Backward direction Y.
 * @param bz Backward direction Z.
 */
export function resolveCameraCollision(
  world: CameraWorld | null,
  ox: number,
  oy: number,
  oz: number,
  bx: number,
  by: number,
  bz: number,
  out: CameraCollisionResult | null = null,
  options: CameraCollisionOptions = CAMERA_COLLISION,
): CameraCollisionResult {
  const result = out ?? (out = { distance: 0, x: 0, y: 0, z: 0, hit: false, t: null })
  const { maxDistance, minDistance, margin, floorY } = options

  const hit = world && typeof world.rayWorld === 'function' ? world.rayWorld(ox, oy, oz, bx, by, bz, maxDistance, null) : null

  let distance = maxDistance
  if (hit) distance = Math.max(minDistance, hit.t - margin)

  result.distance = distance
  result.hit = Boolean(hit)
  result.t = hit ? hit.t : null
  result.x = ox + bx * distance
  result.y = oy + by * distance
  result.z = oz + bz * distance
  if (result.y < floorY) result.y = floorY
  return result
}
