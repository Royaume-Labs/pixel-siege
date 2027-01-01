import { isInsideWorldBounds } from "@/game/world/collision/collision-queries"
import type { QueryCollider } from "@/game/world/collision/collision-queries"
import type { MapTerrain } from "@/game/world/map-definition"
import { DEFAULT_SPAWN, type Point } from "@/game/world/world-constants"

export interface SpawnSource {
  colliders?: readonly QueryCollider[]
  spawn?: Point
  halfExtent?: number
  /** The relief the spots stand on: none on a flat world, where everywhere is walked. */
  terrain?: MapTerrain | null
}

const ATTEMPTS = 200
/** Room an enemy needs. */
export const SPOT_RADIUS = 0.7
/** Added to that room around every collider. */
const COLLIDER_MARGIN = 0.6
/** Lower than this over the ground, a collider is walked over. */
const MIN_COLLIDER_TOP = 0.5
/** Higher than this over the ground, a collider is above the heads and stops nobody: a lintel, a balcony. */
const MIN_HEADROOM = 2.5
/** Metres kept from the edge of the map. */
const BOUND_MARGIN = 3
/** Metres between two looks at the ground on the way from a player to a spot. */
const WALK_STEP = 1
/** Rise of the ground from one look to the next that a body climbs; more is a step it cannot, a parapet or a storey. */
const WALK_RISE = 1.1

/**
 * Finds free places on the map. It reads the live colliders of its `World`, so
 * a wall put up during the run counts at once. On a relief, a spot is a place
 * one walks, and one a body reaches from the player in a straight line: never
 * in the moat, on a roof, nor behind a rampart.
 */
export class SpawnManager {
  readonly #colliders: readonly QueryCollider[]
  readonly #halfExtent: number | undefined
  readonly #terrain: MapTerrain | null
  readonly spawn: Readonly<Point>

  constructor({ colliders = [], spawn = DEFAULT_SPAWN, halfExtent, terrain = null }: SpawnSource = {}) {
    this.#colliders = colliders
    this.#halfExtent = halfExtent
    this.#terrain = terrain
    this.spawn = spawn
  }

  isFreeSpot(x: number, z: number, radius: number = SPOT_RADIUS): boolean {
    if (!isInsideWorldBounds(x, z, BOUND_MARGIN, this.#halfExtent)) return false

    const ground = this.#terrain?.heightAt(x, z) ?? 0

    if (this.#terrain && !this.#terrain.walkableAt(x, z)) return false

    const room = radius + COLLIDER_MARGIN

    for (const box of this.#colliders) {
      if (!box.alive || !box.solid) continue
      if (box.maxy < ground + MIN_COLLIDER_TOP || box.miny >= ground + MIN_HEADROOM) continue
      if (x > box.minx - room && x < box.maxx + room && z > box.minz - room && z < box.maxz + room) {
        return false
      }
    }

    return true
  }

  /**
   * A free spot between two distances of `origin`, or null when none is found.
   * Each attempt takes two draws, the angle then the distance. On a relief, the
   * spot is also one a body walks to from `origin`.
   */
  randomFreeSpot(random: () => number, origin: Point, minDistance: number, maxDistance: number): Point | null {
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const angle = random() * Math.PI * 2
      const distance = minDistance + (maxDistance - minDistance) * Math.sqrt(random())
      const x = origin.x + Math.cos(angle) * distance
      const z = origin.z + Math.sin(angle) * distance

      if (!this.isFreeSpot(x, z)) continue
      if (!this.walks(origin.x, origin.z, x, z)) continue

      return { x, z }
    }

    return null
  }

  /**
   * Whether a body walks straight from `from` to `to`: on the floors all the
   * way, up no step it could not climb. True on a flat world, where everywhere
   * is walked.
   */
  walks(fromX: number, fromZ: number, toX: number, toZ: number): boolean {
    const terrain = this.#terrain

    if (!terrain) return true

    const steps = Math.max(1, Math.ceil(Math.hypot(toX - fromX, toZ - fromZ) / WALK_STEP))
    let ground = terrain.heightAt(fromX, fromZ)

    for (let i = 1; i <= steps; i++) {
      const x = fromX + ((toX - fromX) * i) / steps
      const z = fromZ + ((toZ - fromZ) * i) / steps
      const height = terrain.heightAt(x, z)

      if (!terrain.walkableAt(x, z) || Math.abs(height - ground) > WALK_RISE) return false
      ground = height
    }

    return true
  }
}
