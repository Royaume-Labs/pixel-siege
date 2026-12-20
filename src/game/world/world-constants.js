/**
 * World constants mirrored from the legacy implementation. They describe the
 * shape of the generated world and must stay in sync with `legacy/` until the
 * migration is validated.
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
export const OPENING_SIDES = Object.freeze(['N', 'S', 'E', 'W'])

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
