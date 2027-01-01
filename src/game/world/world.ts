import type { ChestStyle } from "@/game/data/loot-models"
import type { Zone } from "@/shared/types/telemetry"
import { collideCircle, rayEnemies, rayWorld, type CircleHit, type EnemyHit, type EnemyView, type RayHit } from "@/game/world/collision/collision-queries"
import { Collider, type ColliderData } from "@/game/world/collision/collider"
import { ColliderGrid } from "@/game/world/collision/collider-grid"
import { isMapDefinition, type MapDefinition, type MapTerrain, type WorldGeneration } from "@/game/world/map-definition"
import { SpawnManager } from "@/game/world/spawn-manager"
import { DEFAULT_SPAWN, DEFAULT_THRONE, WORLD_HALF_EXTENT, type Point } from "@/game/world/world-constants"

export type { WorldGeneration }

/** Sampling distance of rays against the relief, in metres. */
const TERRAIN_RAY_STEP = 0.25

/** The place of a point no map of the registry holds: the edge of the world, as the statistics keep it. */
export const OUTSIDE: Readonly<Zone> = Object.freeze({ kind: "forest", name: "Hors du Royaume" })

/** Produces a map: one of `maps.ts` in the game, anything alike in the tests. */
export interface WorldGeneratorLike {
  generate(seed: unknown): WorldGeneration
}

/**
 * The map of a run: its colliders, its ground and its spawn points. It answers
 * the collision queries of every system, so that none reads the colliders
 * itself, and it never owns an actor nor draws anything.
 *
 * Without a map, before `regenerate()` or after `dispose()`, it is inert: every
 * query finds nothing. With one that has no relief, the ground is flat.
 */
export class World {
  readonly generator: WorldGeneratorLike | null
  #disposed = false
  #generated = false
  #seedStr = ""
  #colliders: Collider[] = []
  #collidersView: readonly Collider[] | null = null
  #spawn: Readonly<Point> = DEFAULT_SPAWN
  #terrain: MapTerrain | null = null
  #map: MapDefinition | null = null
  /** Built on the first query of a relief, dropped on any change. */
  #grid: ColliderGrid | null = null
  #spawnManager = new SpawnManager()

  constructor({ generator = null }: { generator?: WorldGeneratorLike | null } = {}) {
    this.generator = generator
  }

  /** True once a map has been adopted and not disposed since. */
  get isGenerated() {
    return this.#generated
  }

  get seedStr() {
    return this.#seedStr
  }

  /**
   * Frozen snapshot of the colliders, the same one until the collection
   * changes through `addCollider()` or `removeCollider()`.
   */
  get colliders(): readonly Collider[] {
    this.#collidersView ??= Object.freeze(this.#colliders.slice())
    return this.#collidersView
  }

  get spawn(): Readonly<Point> {
    return this.#spawn
  }

  /** Free spots around a point, against the colliders of the moment. */
  get spawnManager() {
    return this.#spawnManager
  }

  /** The map of the registry the world was made from: its places, its fixtures and its rules. `null` for any other world. */
  get map(): MapDefinition | null {
    return this.#map
  }

  /** The relief of the map, or `null` where the ground is flat. */
  get terrain(): MapTerrain | null {
    return this.#terrain
  }

  /** Half side of the playable square, in metres. */
  get halfExtent(): number {
    return this.#terrain ? this.#terrain.halfExtent : WORLD_HALF_EXTENT
  }

  /** Whether the ground itself rises and falls. */
  get hasRelief() {
    return this.#terrain !== null
  }

  heightAt(x: number, z: number): number {
    return this.#terrain ? this.#terrain.heightAt(x, z) : 0
  }

  /** The place of the map a point stands in; outside every one without a map. */
  zoneAt(x: number, z: number): Zone {
    return this.#map ? this.#map.zoneAt(x, z) : OUTSIDE
  }

  /** The look of the chests of the place a point stands in; the common one without a map. */
  chestStyleAt(x: number, z: number): ChestStyle {
    return this.#map ? this.#map.chestStyleAt(x, z) : "ordinary"
  }

  /** Where the king takes his seat at the last wave: the throne of the map. */
  get throne(): Readonly<Point> {
    return this.#map ? this.#map.boss.throne : DEFAULT_THRONE
  }

  /** How high the seat of the king stands over the floor under it. */
  get throneRise(): number {
    return this.#map ? this.#map.boss.rise : 0
  }

  /** The way the map knows from a point to a player for a body that cannot walk straight to them; `false` without a map that knows one. */
  directionAt(x: number, z: number, target: Readonly<Point>, out: Point): boolean {
    return this.#map?.directionAt?.(x, z, target, out) ?? false
  }

  /** Whether the map knows a way from a point to a player; `true` without a map that knows any, or where it knows none. */
  reaches(x: number, z: number, target: Readonly<Point>): boolean {
    return this.#map?.reaches?.(x, z, target) ?? true
  }

  /** Whether the map knows its ways around a player: `false` in a place it cannot get out of; `true` without a map that knows any. */
  knowsWays(target: Readonly<Point>): boolean {
    return this.#map?.knowsWays?.(target) ?? true
  }

  /** Opens a frame for the ways of the map: the searches it carries are spread over the frames. */
  directionsFrame(): void {
    this.#map?.directionsFrame?.()
  }

  /** Whether the ground at a point is one a body walks; true on a world without relief. */
  walkableAt(x: number, z: number): boolean {
    return this.#terrain ? this.#terrain.walkableAt(x, z) : true
  }

  /**
   * Replace the map by the one its generator makes of `seed`. When the
   * generator throws, the previous map stays.
   */
  regenerate(seed: unknown): World {
    if (this.#disposed) throw new Error("Cannot use a disposed world")
    if (this.generator === null) {
      throw new Error("A world needs a generator to regenerate")
    }

    const next = this.generator.generate(seed)
    this.#clear()
    this.#seedStr = next.seedStr
    this.#colliders = next.colliders.slice()
    this.#spawn = Object.freeze({ x: next.spawn.x, z: next.spawn.z })
    this.#terrain = next.terrain ?? null
    this.#map = isMapDefinition(this.generator) ? this.generator : null
    this.#adoptFixtures()
    this.#spawnManager = new SpawnManager({ colliders: this.#colliders, spawn: this.#spawn, halfExtent: this.halfExtent, terrain: this.#terrain })
    this.#generated = true
    return this
  }

  /** Drop the map. Safe to call several times. */
  dispose() {
    this.#disposed = true
    this.#clear()
  }

  /**
   * Circle versus the colliders and the ground, pushing `pos` out of every box
   * it overlaps when `doResolve` is true.
   *
   * @param feetY Y of the bottom of the body.
   * @param out Result to reuse, for the calls of every frame.
   * @returns `hit` when a box overlaps the circle; `support` is the highest top
   *   the feet rest on.
   */
  collideCircle(pos: Point, radius: number, feetY: number, bodyHeight: number, doResolve = false, out: CircleHit | null = null): CircleHit {
    const near = this.#gridOrNull()?.near(pos.x, pos.z, radius)
    const result = collideCircle(near ?? this.#colliders, pos, radius, feetY, bodyHeight, doResolve, out)

    if (this.hasRelief) {
      // The relief carries the body wherever no box stands higher.
      const ground = this.heightAt(pos.x, pos.z)

      if (result.support === null || ground > result.support) {
        result.support = ground
      }
    }

    return result
  }

  /**
   * Nearest collider or ground a ray meets before `maxT`, or null.
   *
   * @param out Result to reuse, for the calls of every frame.
   * @returns `ground` when the ray ends on the ground; `col` is then null.
   */
  rayWorld(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxT: number,
    skipCollider: ColliderData | null = null,
    out: RayHit<ColliderData> | null = null,
  ): RayHit<ColliderData> | null {
    if (!this.#generated) return null

    const along = this.#gridOrNull()?.along(ox, oz, dx, dz, maxT)
    const hit = rayWorld(along ?? this.#colliders, ox, oy, oz, dx, dy, dz, maxT, skipCollider, out)

    if (!this.hasRelief) return hit
    // March the relief up to the nearest box.
    const end = hit?.t ?? maxT

    for (let t = TERRAIN_RAY_STEP; t < end; t += TERRAIN_RAY_STEP) {
      const ground = this.heightAt(ox + dx * t, oz + dz * t)

      if (oy + dy * t >= ground) continue

      const result = out ?? ({} as RayHit<ColliderData>)
      result.t = t
      result.col = null
      result.ground = true
      return result
    }

    return hit
  }

  /** Nearest of `enemies` a ray meets before `maxT`, or null. */
  rayEnemies<E extends EnemyView>(
    enemies: readonly E[],
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxT: number,
    ignore: readonly E[] | null = null,
    out: EnemyHit<E> | null = null,
  ): EnemyHit<E> | null {
    if (!this.#generated) return null

    return rayEnemies(enemies, ox, oy, oz, dx, dy, dz, maxT, ignore, out)
  }

  /** @returns False when the collider was already there. */
  addCollider(collider: Collider): boolean {
    if (this.#disposed || this.#colliders.includes(collider)) return false

    this.#colliders.push(collider)
    this.#forgetViews()
    return true
  }

  /** @returns False when the collider was not there. */
  removeCollider(collider: Collider): boolean {
    const index = this.#colliders.indexOf(collider)

    if (index === -1) return false

    this.#colliders.splice(index, 1)
    this.#forgetViews()
    return true
  }

  /** The boxes of the map that move, once: each copy lives and dies with its box. */
  #adoptFixtures() {
    for (const box of this.#map?.fixtures?.boxes ?? []) this.#colliders.push(new Collider(box).follow(box))
  }

  /** A small flat world is faster to scan. */
  #gridOrNull() {
    if (this.#terrain === null) return null

    this.#grid ??= new ColliderGrid(this.#colliders)
    return this.#grid
  }

  #forgetViews() {
    this.#collidersView = null
    this.#grid = null
  }

  #clear() {
    this.#colliders = []
    this.#forgetViews()
    this.#spawn = DEFAULT_SPAWN
    this.#terrain = null
    this.#map = null
    this.#spawnManager = new SpawnManager()
    this.#seedStr = ""
    this.#generated = false
  }
}
