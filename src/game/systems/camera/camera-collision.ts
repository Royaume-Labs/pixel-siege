import { THIRD_PERSON_CAMERA } from '../../core/constants.ts'

/**
 * Camera collision constants and third-person collision query.
 *
 * Mirrors the legacy third-person camera raycast in `updateCamera`: one ray
 * from the shoulder pivot along the backward view direction, against the world
 * colliders through `World.rayWorld()` (Task 06). The camera stops `0.35`
 * units in front of the hit and never closer than `0.6` units from the pivot,
 * and never goes below `y = 0.35`. No new collision formula is implemented
 * here: the distances are the legacy `THIRD_PERSON_CAMERA` constants.
 */
export const CAMERA_COLLISION = Object.freeze({
  /** Shoulder pivot lateral offset (`cy * 0.75`). */
  shoulderOffset: THIRD_PERSON_CAMERA.SHOULDER_OFFSET,
  /** Legacy maximum third-person distance (`maxDist`). */
  maxDistance: THIRD_PERSON_CAMERA.DISTANCE,
  /** Legacy minimum distance after a hit (`Math.max(0.6, ...)`). */
  minDistance: THIRD_PERSON_CAMERA.MIN_DISTANCE,
  /** Legacy pull-back margin from a hit (`wr.t - 0.35`). */
  margin: THIRD_PERSON_CAMERA.OCCLUSION_MARGIN,
  /** Legacy floor clamp of the third-person camera (`cyy < 0.35`). */
  floorY: THIRD_PERSON_CAMERA.MIN_HEIGHT,
})

/**
 * Resolve the third-person camera position along the backward ray.
 *
 * @param {{ rayWorld?: Function }|null} world World collision owner.
 * @param {number} ox Ray origin X (shoulder pivot).
 * @param {number} oy Ray origin Y (head height).
 * @param {number} oz Ray origin Z (shoulder pivot).
 * @param {number} bx Backward direction X.
 * @param {number} by Backward direction Y.
 * @param {number} bz Backward direction Z.
 * @param {{ distance: number, x: number, y: number, z: number, hit: boolean, t: number|null }} [out]
 * @param {typeof CAMERA_COLLISION} [options]
 * @returns {{ distance: number, x: number, y: number, z: number, hit: boolean, t: number|null }}
 */
export function resolveCameraCollision(
  world: { rayWorld?: Function } | null,
  ox: number,
  oy: number,
  oz: number,
  bx: number,
  by: number,
  bz: number,
  out: { distance: number; x: number; y: number; z: number; hit: boolean; t: number | null } = null,
  options: typeof CAMERA_COLLISION = CAMERA_COLLISION,
): { distance: number; x: number; y: number; z: number; hit: boolean; t: number | null } {
  const result =
    out ?? (out = { distance: 0, x: 0, y: 0, z: 0, hit: false, t: null })
  const { maxDistance, minDistance, margin, floorY } = options

  const hit =
    world && typeof world.rayWorld === 'function'
      ? world.rayWorld(ox, oy, oz, bx, by, bz, maxDistance, null)
      : null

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
