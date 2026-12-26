import type { KingdomScene } from './royaume/plan.ts'
import { groundHeight, PLAY } from './royaume/ground.ts'
import {
  collideCircle,
  rayEnemies,
  rayWorld,
  type CircleHit,
  type EnemyHit,
  type EnemyView,
  type RayHit,
} from './collision/collision-queries.ts'
import type { Collider } from './collision/collider.ts'
import { ColliderGrid } from './collision/collider-grid.ts'
import { SpawnManager } from './spawn-manager.ts'
import {
  DEFAULT_SPAWN,
  WORLD_HALF_EXTENT,
  type Point,
} from './world-constants.ts'



/** Sampling distance of rays against the relief, in metres. */
const TERRAIN_RAY_STEP = 0.25

/** What a map hands over to the `World`. */
export interface WorldGeneration {
  seedStr: string
  colliders: readonly Collider[]
  /** Player spawn point. */
  spawn: Point
  /** The fixed map, drawn and collided from its own plan. */
  kingdom?: KingdomScene | null
}

/** Produces a map: `KingdomMap` in the game, anything alike in the tests. */
export interface WorldGeneratorLike {
  generate(seed: unknown): WorldGeneration
}

/**
 * The map of a run: its colliders, its ground and its spawn points. It answers
 * the collision queries of every system, so that none reads the colliders
 * itself, and it never owns an actor nor draws anything.
 *
 * Without a map, before `regenerate()` or after `dispose()`, it is inert: every
 * query finds nothing. With one that has no `kingdom`, the ground is flat.
 */
export class World {
  readonly generator: WorldGeneratorLike | null
  #disposed = false
  #generated = false
  #seedStr = ''
  #colliders: Collider[] = []
  #collidersView: readonly Collider[] | null = null
  #spawn: Readonly<Point> = DEFAULT_SPAWN
  #kingdom: KingdomScene | null = null
  /** Built on the first query of the kingdom, dropped on any change. */
  #grid: ColliderGrid | null = null
  #spawnManager = new SpawnManager()

  constructor({
    generator = null,
  }: { generator?: WorldGeneratorLike | null } = {}) {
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

  /** Plan of the fixed map, or null for any other world. */
  get kingdom(): KingdomScene | null {
    return this.#kingdom
  }

  /** Half side of the playable square, in metres. */
  get halfExtent(): number {
    return this.#kingdom ? PLAY : WORLD_HALF_EXTENT
  }

  /** Whether the ground itself rises and falls. */
  get hasRelief() {
    return this.#kingdom !== null
  }

  heightAt(x: number, z: number): number {
    return this.#kingdom ? groundHeight(x, z) : 0
  }

  /**
   * Replace the map by the one its generator makes of `seed`. When the
   * generator throws, the previous map stays.
   */
  regenerate(seed: unknown): World {
    if (this.#disposed) throw new Error('Cannot use a disposed world')
    if (this.generator === null) {
      throw new Error('A world needs a generator to regenerate')
    }
    const next = this.generator.generate(seed)
    this.#clear()
    this.#seedStr = next.seedStr
    this.#colliders = next.colliders.slice()
    this.#spawn = Object.freeze({ x: next.spawn.x, z: next.spawn.z })
    this.#kingdom = next.kingdom ?? null
    this.#spawnManager = new SpawnManager({
      colliders: this.#colliders,
      spawn: this.#spawn,
      halfExtent: this.halfExtent,
    })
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
  collideCircle(
    pos: Point,
    radius: number,
    feetY: number,
    bodyHeight: number,
    doResolve = false,
    out: CircleHit | null = null,
  ): CircleHit {
    const near = this.#gridOrNull()?.near(pos.x, pos.z, radius)
    const result = collideCircle(
      near ?? this.#colliders,
      pos,
      radius,
      feetY,
      bodyHeight,
      doResolve,
      out,
    )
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
    skipCollider: Collider | null = null,
    out: RayHit<Collider> | null = null,
  ): RayHit<Collider> | null {
    if (!this.#generated) return null
    const along = this.#gridOrNull()?.along(ox, oz, dx, dz, maxT)
    const hit = rayWorld(
      along ?? this.#colliders,
      ox,
      oy,
      oz,
      dx,
      dy,
      dz,
      maxT,
      skipCollider,
      out,
    )
    if (!this.hasRelief) return hit
    // March the relief up to the nearest box.
    const end = hit?.t ?? maxT
    for (let t = TERRAIN_RAY_STEP; t < end; t += TERRAIN_RAY_STEP) {
      const ground = this.heightAt(ox + dx * t, oz + dz * t)
      if (oy + dy * t >= ground) continue
      const result = out ?? ({} as RayHit<Collider>)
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

  /** A small flat world is faster to scan. */
  #gridOrNull() {
    if (this.#kingdom === null) return null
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
    this.#kingdom = null
    this.#spawnManager = new SpawnManager()
    this.#seedStr = ''
    this.#generated = false
  }
}
