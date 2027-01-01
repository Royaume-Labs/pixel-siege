/** A place on the ground. */
export interface Point {
  x: number
  z: number
}

/** Half side of a world without the kingdom, as in the tests. */
export const WORLD_HALF_EXTENT = 80

/** Seed used when none is given. */
export const DEFAULT_SEED = "ROYAUME"

export const DEFAULT_SPAWN: Readonly<Point> = Object.freeze({ x: 0, z: 0 })

/** Where the king is set on a world without a map. */
export const DEFAULT_THRONE: Readonly<Point> = Object.freeze({ x: 0, z: 0 })
