/**
 * World constants. They describe the shape of the generated world.
 */

/** Side of the occupancy grid, in tiles (legacy `MAP`). */
export const MAP_SIZE = 64

/** Size of one grid tile in world units (legacy `T`). */
export const TILE_SIZE = 2.5

/**
 * Half extent of the playable world on X and Z, in world units (legacy
 * `HALF`). The world spans `[-WORLD_HALF_EXTENT, WORLD_HALF_EXTENT]` on both
 * axes.
 */
export const WORLD_HALF_EXTENT = (MAP_SIZE * TILE_SIZE) / 2

/**
 * Legacy world border: four solid boxes framing the playable area (legacy
 * `genWorld` `worldBox` calls with `kind: 'border'`). Each side is a box of
 * thickness `1.2`, height `7` and length `HALF * 2 + 2.4`, centred `0.5` units
 * outside the playable half extent on its axis (`x = ±(HALF + 0.5)` for the
 * west/east sides, `z = ±(HALF + 0.5)` for the north/south sides). The values
 * are the legacy formulas, not rounded literals, so bounds computed from them
 * are bit-for-bit the legacy bounds.
 */
export const WORLD_BORDER = Object.freeze({
  offset: 0.5,
  thickness: 1.2,
  height: 7,
  length: WORLD_HALF_EXTENT * 2 + 2.4,
})

/** Seed used when the player submits an empty seed (legacy fallback). */
export const DEFAULT_SEED = 'ROYAUME'

/** Maximum length of a normalized seed string (legacy `slice(0, 16)`). */
export const MAX_SEED_LENGTH = 16

/** Player spawn point at the centre of the world (legacy `WORLD.spawn`). */
export const DEFAULT_SPAWN = Object.freeze({ x: 0, z: 0 })

/**
 * Occupancy grid cell states, matching the legacy `occ` values: free tiles can
 * receive structures or accessories, roads and the central plaza block both.
 */
export const OCCUPANCY = Object.freeze({
  FREE: 0,
  STRUCTURE: 1,
  ACCESSORY: 2,
  ROAD: 3,
})

/** Categories shared by every structure instance. */
export const STRUCTURE_CATEGORIES = Object.freeze({
  BUILDING: 'building',
  PROP: 'prop',
})

/** Building wall sides, in the legacy opening order (`N`, `S`, `E`, `W`). */
export const OPENING_SIDES = Object.freeze(['N', 'S', 'E', 'W'] as const)

/** Opening types cut into a building wall (legacy `sideOpenings`). */
export const OPENING_TYPES = Object.freeze({
  DOOR: 'door',
  WINDOW: 'window',
  GAP: 'gap',
})

/** Runtime states of a building access point (entrance). */
export const ENTRANCE_STATES = Object.freeze({
  OPEN: 'open',
  CLOSED: 'closed',
})

export type StructureCategory =
  (typeof STRUCTURE_CATEGORIES)[keyof typeof STRUCTURE_CATEGORIES]
export type OpeningSide = (typeof OPENING_SIDES)[number]
export type OpeningType = (typeof OPENING_TYPES)[keyof typeof OPENING_TYPES]
export type EntranceState =
  (typeof ENTRANCE_STATES)[keyof typeof ENTRANCE_STATES]
