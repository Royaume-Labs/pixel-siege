import { isInsideWorldBounds } from './collision/collision-queries.ts'
import type { QueryCollider } from './collision/collision-queries.ts'
import { DEFAULT_SPAWN, type Point } from './world-constants.ts'

export interface SpawnSource {
  colliders?: readonly QueryCollider[]
  spawn?: Point
  halfExtent?: number
}

const ATTEMPTS = 200
/** Room an enemy needs. */
export const SPOT_RADIUS = 0.7
/** Added to that room around every collider. */
const COLLIDER_MARGIN = 0.6
/** Lower than this, a collider is walked over. */
const MIN_COLLIDER_TOP = 0.5
/** Metres kept from the edge of the map. */
const BOUND_MARGIN = 3

/**
 * Finds free places on the map. It reads the live colliders of its `World`, so
 * a wall put up during the run counts at once.
 */
export class SpawnManager {
  readonly #colliders: readonly QueryCollider[]
  readonly #halfExtent: number | undefined
  readonly spawn: Readonly<Point>

  constructor({
    colliders = [],
    spawn = DEFAULT_SPAWN,
    halfExtent,
  }: SpawnSource = {}) {
    this.#colliders = colliders
    this.#halfExtent = halfExtent
    this.spawn = spawn
  }

  isFreeSpot(x: number, z: number, radius: number = SPOT_RADIUS): boolean {
    if (!isInsideWorldBounds(x, z, BOUND_MARGIN, this.#halfExtent)) return false
    const room = radius + COLLIDER_MARGIN
    for (const box of this.#colliders) {
      if (!box.alive || !box.solid || box.maxy < MIN_COLLIDER_TOP) continue
      if (
        x > box.minx - room &&
        x < box.maxx + room &&
        z > box.minz - room &&
        z < box.maxz + room
      ) {
        return false
      }
    }
    return true
  }

  /**
   * A free spot between two distances of `origin`, or null when none is found.
   * Each attempt takes two draws, the angle then the distance.
   */
  randomFreeSpot(
    random: () => number,
    origin: Point,
    minDistance: number,
    maxDistance: number,
  ): Point | null {
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const angle = random() * Math.PI * 2
      const distance =
        minDistance + (maxDistance - minDistance) * Math.sqrt(random())
      const x = origin.x + Math.cos(angle) * distance
      const z = origin.z + Math.sin(angle) * distance
      if (this.isFreeSpot(x, z)) return { x, z }
    }
    return null
  }
}
