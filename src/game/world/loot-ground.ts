/* Where a chest rests on the relief. */

/** The corners of a footprint, as multiples of its half width and half depth. */
const CORNERS: readonly (readonly [number, number])[] = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
]

/**
 * Height of the ground a chest stands on: the lowest under the corners of its
 * footprint. On a slope the chest stands straight over its lowest corner, so
 * that none of its sides is buried.
 */
export const chestFloor = (heightAt: (x: number, z: number) => number, x: number, z: number, halfX: number, halfZ: number): number => {
  let floor = Infinity

  for (const [dx, dz] of CORNERS) floor = Math.min(floor, heightAt(x + dx * halfX, z + dz * halfZ))

  return floor
}
