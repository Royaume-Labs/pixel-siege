import { SeededRandom, hashSeed } from '../core/rng.ts'
import { isInsideWorldBounds } from './collision/collision-queries.ts'
import { DEFAULT_SPAWN } from './world-constants.ts'

/**
 * Spawn responsibility of the world: where the player starts, where enemies
 * and chests may appear, and the legacy validity rules for a free spot. It
 * describes positions only: it never owns, spawns or updates a gameplay
 * entity, and all of its queries are pure reads over the world's collider
 * collection.
 */

/** Number of attempts of the legacy `randomFreeSpot` loop. */
export const SPAWN_ATTEMPTS = 200

/** Acceptance radius used by the legacy `randomFreeSpot` (legacy `0.7`). */
export const SPOT_RADIUS = 0.7

/** Margin added around a collider by the legacy `isFreeSpot` (`r + 0.6`). */
export const SPOT_COLLIDER_MARGIN = 0.6

/** Colliders lower than this top are walked over and never block a spot. */
export const SPOT_MIN_COLLIDER_TOP = 0.5

/**
 * Distance kept from the world border by the legacy `isFreeSpot` rule
 * (`HALF - 3`). The legacy `genWorld` uses `HALF - 4` as its generation guard.
 */
export const FREE_SPOT_BOUND_MARGIN = 3

/** Border margin of the legacy generation guard (`HALF - 4`). */
export const GENERATION_BOUND_MARGIN = 4

/**
 * Deterministic enemy spawn candidates emitted per generated world. They sit
 * in the legacy wave-spawn ring around the world centre: at least
 * `ENEMY_SPAWN_MIN_DISTANCE` and at most `ENEMY_SPAWN_MAX_DISTANCE` away from
 * the player spawn (the legacy `randomFreeSpot(Math.random, P.pos, 15, 34)`).
 */
export const ENEMY_SPAWN_CANDIDATE_COUNT = 24
export const ENEMY_SPAWN_MIN_DISTANCE = 15
export const ENEMY_SPAWN_MAX_DISTANCE = 34

/** Stream tag appended to the normalized seed to derive the spawn stream. */
const ENEMY_SPAWN_STREAM_TAG = ':enemy-spawn'

/** Legacy `TAU`. */
const TAU = Math.PI * 2

function resolveDraw(rng: { next: () => number } | (() => number) | null) {
  if (typeof rng === 'function') return rng
  if (
    rng !== null &&
    typeof rng === 'object' &&
    typeof rng.next === 'function'
  ) {
    return () => rng.next()
  }
  throw new TypeError('Spawn RNG must be a callable or expose next()')
}

function assertOrigin(origin: { x: any; z: any } | null) {
  if (
    origin === null ||
    typeof origin !== 'object' ||
    !Number.isFinite(origin.x) ||
    !Number.isFinite(origin.z)
  ) {
    throw new TypeError('Spawn origin must expose finite x and z coordinates')
  }
}

/**
 * Legacy `isFreeSpot(x, z, r)`: true when `(x, z)` lies inside the free-spot
 * bounds (`HALF - 3`) and outside every alive, solid collider whose top is at
 * least `0.5`, expanded by `r + 0.6`.
 *
 * @param {readonly object[]} colliders Collider collection, in emission order.
 * @param {number} x
 * @param {number} z
 * @param {number} [radius] Circle radius (legacy callers use `0.7` / `0.9` / `1.0`).
 * @returns {boolean}
 */
export function isFreeSpot(
  colliders: readonly object[],
  x: number,
  z: number,
  radius: number = SPOT_RADIUS,
  halfExtent = undefined,
): boolean {
  if (!isInsideWorldBounds(x, z, FREE_SPOT_BOUND_MARGIN, halfExtent)) {
    return false
  }
  for (let k = 0; k < colliders.length; k++) {
    const collider = colliders[k]
    if (!collider.alive || !collider.solid) continue
    if (collider.maxy < SPOT_MIN_COLLIDER_TOP) continue
    if (
      x > collider.minx - radius - SPOT_COLLIDER_MARGIN &&
      x < collider.maxx + radius + SPOT_COLLIDER_MARGIN &&
      z > collider.minz - radius - SPOT_COLLIDER_MARGIN &&
      z < collider.maxz + radius + SPOT_COLLIDER_MARGIN
    ) {
      return false
    }
  }
  return true
}

/**
 * Legacy `randomFreeSpot(rng, minDistFrom, minD, maxD)`: up to 200 attempts,
 * each consuming exactly two draws in this order — `a = rng() * TAU`, then
 * `d = lerp(minD, maxD, sqrt(rng()))` — returning the first point accepted by
 * `isFree`, or `null` when every attempt is rejected.
 *
 * `rng` is explicit (a callable or an object exposing `next()`) so a caller
 * can use its own `SeededRandom` stream without disturbing the generation
 * stream.
 *
 * @param {(() => number)|{ next: () => number }} rng
 * @param {{ x: number, z: number }} origin Point distances are measured from.
 * @param {number} minDistance
 * @param {number} maxDistance
 * @param {(x: number, z: number) => boolean} isFree Validity check of a spot.
 * @returns {{ x: number, z: number }|null}
 */
export function randomFreeSpot(
  rng: (() => number) | { next: () => number },
  origin: { x: number; z: number },
  minDistance: number,
  maxDistance: number,
  isFree: (x: number, z: number) => boolean = (x, z) => isFreeSpot([], x, z),
): { x: number; z: number } | null {
  const draw = resolveDraw(rng)
  assertOrigin(origin)
  if (typeof isFree !== 'function') {
    throw new TypeError('Spawn spot validator must be a function')
  }
  if (maxDistance < minDistance) {
    throw new RangeError('Spawn max distance must be at least the min distance')
  }

  for (let attempt = 0; attempt < SPAWN_ATTEMPTS; attempt++) {
    const angle = draw() * TAU
    const distance =
      minDistance + (maxDistance - minDistance) * Math.sqrt(draw())
    const x = origin.x + Math.cos(angle) * distance
    const z = origin.z + Math.sin(angle) * distance
    if (isFree(x, z)) return { x, z }
  }
  return null
}

/**
 * Deterministic enemy spawn candidates of a generated world. The candidates
 * come from their own `SeededRandom` stream derived from the normalized seed
 * (`hashSeed(seedStr + ':enemy-spawn')`), so they never consume a draw of the
 * building placement stream and never read the player position. Each
 * candidate passes the legacy `isFreeSpot(x, z, 0.7)` rules against the
 * generated colliders.
 *
 * @param {object} input
 * @param {string} input.seedStr Normalized world seed.
 * @param {readonly object[]} input.colliders Generated collider collection.
 * @param {number} [input.count] Candidate target count.
 * @param {{ x: number, z: number }} [input.origin] Ring centre (the player spawn).
 * @param {number} [input.minDistance]
 * @param {number} [input.maxDistance]
 * @returns {{ x: number, z: number }[]}
 */
export function createEnemySpawnCandidates({
  seedStr,
  colliders,
  count = ENEMY_SPAWN_CANDIDATE_COUNT,
  origin = DEFAULT_SPAWN,
  minDistance = ENEMY_SPAWN_MIN_DISTANCE,
  maxDistance = ENEMY_SPAWN_MAX_DISTANCE,
}: { seedStr: string; colliders: readonly object[]; count?: number; origin?: { x: number; z: number }; minDistance?: number; maxDistance?: number }): { x: number; z: number }[] {
  const stream = new SeededRandom(
    hashSeed(`${seedStr}${ENEMY_SPAWN_STREAM_TAG}`),
  )
  const isFree = (x: number, z: number) => isFreeSpot(colliders, x, z, SPOT_RADIUS)
  const candidates = []
  for (let index = 0; index < count; index++) {
    const spot = randomFreeSpot(
      stream,
      origin,
      minDistance,
      maxDistance,
      isFree,
    )
    if (spot === null) break
    candidates.push(spot)
  }
  return candidates
}

function freezePoints(points: any[] | readonly { x: number; z: number }[]) {
  return Object.freeze(
    points.map((point: { x: any; z: any }) => Object.freeze({ x: point.x, z: point.z })),
  )
}

function freezeChestSpots(spots: any[] | readonly { x: number; z: number; inside?: boolean }[]) {
  return Object.freeze(
    spots.map((spot: { x: any; z: any; inside: boolean }) =>
      Object.freeze({ x: spot.x, z: spot.z, inside: spot.inside === true }),
    ),
  )
}

function freezeKeyLocations(locations: any[] | readonly { id: string; x: number; z: number }[]) {
  return Object.freeze(
    locations.map((location: { id: any; x: any; z: any }) =>
      Object.freeze({ id: location.id, x: location.x, z: location.z }),
    ),
  )
}

/**
 * Spawn data of one world: player spawn, enemy spawn candidates, chest spawn
 * positions, key locations, the valid-placement check and the world boundary
 * rules. Read-only over the collider collection it was created with; for a
 * `World` that is the world's own live array, so runtime collider changes are
 * seen immediately.
 */
export class SpawnManager {
  #colliders
  #spawn
  #enemySpawnCandidates
  #chestSpots
  #keyLocations
  #halfExtent

  /**
   * @param {object} [source]
   * @param {readonly object[]} [source.colliders] Collider collection read by
   *   `isFreeSpot` and `randomFreeSpot`.
   * @param {{ x: number, z: number }} [source.spawn]
   * @param {readonly { x: number, z: number }[]} [source.enemySpawnCandidates]
   * @param {readonly { x: number, z: number, inside?: boolean }[]} [source.chestSpots]
   * @param {readonly { id: string, x: number, z: number }[]} [source.keyLocations]
   */
  constructor({
    colliders = [],
    spawn = DEFAULT_SPAWN,
    enemySpawnCandidates = [],
    chestSpots = [],
    keyLocations = [],
    halfExtent = undefined,
  }: { colliders?: readonly object[]; spawn?: { x: number; z: number }; enemySpawnCandidates?: readonly { x: number; z: number }[]; chestSpots?: readonly { x: number; z: number; inside?: boolean }[]; keyLocations?: readonly { id: string; x: number; z: number }[] } = {}) {
    this.#halfExtent = halfExtent
    this.#colliders = colliders
    this.#spawn = Object.freeze({ x: spawn.x, z: spawn.z })
    this.#enemySpawnCandidates = freezePoints(enemySpawnCandidates)
    this.#chestSpots = freezeChestSpots(chestSpots)
    this.#keyLocations = freezeKeyLocations(keyLocations)
  }

  /** Player spawn point (the central plaza). */
  get spawn() {
    return this.#spawn
  }

  /** Deterministic enemy spawn candidates of the world. */
  get enemySpawnCandidates() {
    return this.#enemySpawnCandidates
  }

  /** Chest spawn positions rolled by generation. */
  get chestSpots() {
    return this.#chestSpots
  }

  /** Named important world locations. */
  get keyLocations() {
    return this.#keyLocations
  }

  /**
   * Valid-placement check equivalent to the legacy `isFreeSpot(x, z, r)`.
   *
   * @param {number} x
   * @param {number} z
   * @param {number} [radius]
   * @returns {boolean}
   */
  isFreeSpot(x: number, z: number, radius: number = SPOT_RADIUS): boolean {
    return isFreeSpot(this.#colliders, x, z, radius, this.#halfExtent)
  }

  /**
   * RNG-driven candidate lookup equivalent to the legacy
   * `randomFreeSpot(rng, origin, minD, maxD)`, evaluated against this
   * manager's colliders with the legacy acceptance radius `0.7`.
   *
   * @param {(() => number)|{ next: () => number }} rng
   * @param {{ x: number, z: number }} [origin]
   * @param {number} [minDistance]
   * @param {number} [maxDistance]
   * @returns {{ x: number, z: number }|null}
   */
  randomFreeSpot(
    rng: (() => number) | { next: () => number },
    origin: { x: number; z: number } = this.#spawn,
    minDistance: number = ENEMY_SPAWN_MIN_DISTANCE,
    maxDistance: number = ENEMY_SPAWN_MAX_DISTANCE,
  ): { x: number; z: number } | null {
    return randomFreeSpot(rng, origin, minDistance, maxDistance, (x, z) =>
      this.isFreeSpot(x, z, SPOT_RADIUS),
    )
  }

  /**
   * World boundary constraint: true when `(x, z)` lies inside the playable
   * square shrunk by `margin`. Defaults to the legacy `HALF - 3` free-spot
   * rule; pass `GENERATION_BOUND_MARGIN` for the legacy `HALF - 4` guard.
   *
   * @param {number} x
   * @param {number} z
   * @param {number} [margin]
   * @returns {boolean}
   */
  isInsideBounds(x: number, z: number, margin: number = FREE_SPOT_BOUND_MARGIN): boolean {
    return isInsideWorldBounds(x, z, margin, this.#halfExtent)
  }
}
