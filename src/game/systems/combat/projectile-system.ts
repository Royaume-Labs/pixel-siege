import { WORLD_HALF_EXTENT } from '../../world/world-constants.ts'
import { WEAPON_EVENTS } from '../../weapons/weapon-events.ts'
import type {
  EnemyView,
  HitTarget,
  ProjectileSpec,
  Vec3,
  WorldQueries,
} from '../../weapons/types.ts'
import type { EventEmitter } from '../../core/event-bus.ts'

const EMPTY_LIST = Object.freeze([])
/** What `spawn` accepts: a position, the rest has a default. */
export type ProjectileInput = Vec3 &
  Partial<ProjectileSpec> & { radius?: number }

/** Runtime record of a projectile in flight. */
export interface ProjectileRecord extends Omit<
  ProjectileSpec,
  'definitionId' | 'weaponId'
> {
  definitionId: string | null
  weaponId: string | null
  maxLife: number
  radius: number
  /** Another player's round: only shown here, it hurts nothing. */
  ghost?: boolean
}

export interface ProjectileImpact {
  projectile: ProjectileRecord
  target: HitTarget | null
  point: Vec3
  direction: Vec3
}

export interface ProjectileSystemOptions {
  events?: EventEmitter | null
  world?: WorldQueries | null
  getEnemyViews?: () => readonly EnemyView[]
  onImpact?:
    ((projectile: ProjectileRecord, record: ProjectileImpact) => void) | null
  worldHalfExtent?: number
  /** Told of every round as it leaves. */
  onSpawn?: ((projectile: ProjectileRecord) => void) | null
}

/**
 * Player-fired projectiles: legacy rockets and any SDK projectile delivery.
 *
 * Preserves the legacy `updateRockets` motion and collision:
 * - straight motion with gravity `2`, ray from the previous position along
 *   the travel direction against the world (`step + 0.2`) and against enemy
 *   cylinders (`step + 0.3`);
 * - explosion on lifetime expiry, below `minY`, outside the world bounds or on
 *   the first world / enemy hit;
 * - the owner is notified through `onImpact(projectile, record)` and the
 *   entity is removed from the collection at the end of the update, never
 *   while the collection is being iterated.
 */
export class ProjectileSystem {
  declare projectiles: ProjectileRecord[]
  declare onImpact: ProjectileSystemOptions['onImpact']
  declare world: WorldQueries | null
  declare events: EventEmitter | null
  declare disposed: boolean
  declare onSpawn: ProjectileSystemOptions['onSpawn']
  declare worldHalfExtent: number
  declare getEnemyViews: () => readonly EnemyView[]
  /**
   * @param [options.getEnemyViews] Targets passed to
   *   `rayEnemies` (`{ actor, x, y, z, radius, height, dead }`).
   */
  constructor({
    events = null,
    world = null,
    getEnemyViews = () => EMPTY_LIST,
    onImpact = null,
    worldHalfExtent = WORLD_HALF_EXTENT,
    onSpawn = null,
  }: ProjectileSystemOptions = {}) {
    if (onImpact !== null && typeof onImpact !== 'function') {
      throw new TypeError('ProjectileSystem onImpact must be a function')
    }
    this.events = events
    this.world = world
    this.getEnemyViews = getEnemyViews
    this.onImpact = onImpact
    this.worldHalfExtent = worldHalfExtent
    this.onSpawn = onSpawn
    this.projectiles = []
    this.disposed = false
  }

  /**
   * Spawn a projectile. The caller owns the spec; the system copies the
   * fields it needs into a runtime record.
   *
   * @returns The runtime projectile record.
   */
  spawn(spec: ProjectileInput): ProjectileRecord {
    if (this.disposed) {
      throw new Error('Cannot spawn a projectile on a disposed system')
    }
    if (!spec || typeof spec !== 'object') {
      throw new TypeError('Projectile spec must be an object')
    }
    const record = {
      definitionId: spec.definitionId ?? null,
      weaponId: spec.weaponId ?? spec.definitionId ?? null,
      x: spec.x,
      y: spec.y,
      z: spec.z,
      vx: spec.vx ?? 0,
      vy: spec.vy ?? 0,
      vz: spec.vz ?? 0,
      gravity: spec.gravity ?? 0,
      life: spec.life ?? 4,
      maxLife: spec.life ?? 4,
      minY: spec.minY ?? 0.2,
      worldMargin: spec.worldMargin ?? null,
      hitWorld: spec.hitWorld !== false,
      hitEnemies: spec.hitEnemies !== false,
      damage: spec.damage ?? 0,
      payloads: spec.payloads ?? EMPTY_LIST,
      source: spec.source ?? null,
      radius: spec.radius ?? 0,
    } as ProjectileRecord
    for (const field of ['x', 'y', 'z', 'vx', 'vy', 'vz'] as const) {
      if (!Number.isFinite(record[field])) {
        throw new RangeError(`Projectile ${field} must be a finite number`)
      }
    }
    this.projectiles.push(record)
    this.onSpawn?.(record)
    return record
  }

  /**
   * Advance every projectile by `dt` seconds and resolve impacts.
   *
   */
  update(dt: number) {
    if (this.disposed) return
    const remaining = this.projectiles
    for (let i = remaining.length - 1; i >= 0; i--) {
      const projectile = remaining[i]
      projectile.life -= dt
      const speed = Math.hypot(projectile.vx, projectile.vy, projectile.vz)
      const inv = speed > 0 ? 1 / speed : 0
      const dirX = projectile.vx * inv
      const dirY = projectile.vy * inv
      const dirZ = projectile.vz * inv
      const step = speed * dt
      const prevX = projectile.x
      const prevY = projectile.y
      const prevZ = projectile.z

      projectile.x += projectile.vx * dt
      projectile.y += projectile.vy * dt
      projectile.z += projectile.vz * dt
      projectile.vy -= projectile.gravity * dt

      const limit =
        projectile.worldMargin !== null
          ? this.worldHalfExtent - projectile.worldMargin
          : this.worldHalfExtent
      let impact: { target: HitTarget | null; point: Vec3 } | null = null
      if (
        projectile.life <= 0 ||
        projectile.y < projectile.minY ||
        Math.abs(projectile.x) > limit ||
        Math.abs(projectile.z) > limit
      ) {
        impact = {
          target: null,
          point: { x: projectile.x, y: projectile.y, z: projectile.z },
        }
      } else if (projectile.hitWorld && this.world) {
        const worldHit = this.world.rayWorld(
          prevX,
          prevY,
          prevZ,
          dirX,
          dirY,
          dirZ,
          step + 0.2,
          null,
        )
        if (worldHit) {
          impact = {
            target: null,
            point: { x: projectile.x, y: projectile.y, z: projectile.z },
          }
        }
      }

      if (!impact && projectile.hitEnemies && this.world) {
        const enemyHit = this.world.rayEnemies(
          this.getEnemyViews(),
          prevX,
          prevY,
          prevZ,
          dirX,
          dirY,
          dirZ,
          step + 0.3,
          null,
        )
        if (enemyHit) {
          const view = enemyHit.e
          impact = {
            target: view.actor ?? (view as HitTarget),
            point: { x: projectile.x, y: projectile.y, z: projectile.z },
          }
        }
      }

      if (!impact) continue

      this.#impact(projectile, impact, { x: dirX, y: dirY, z: dirZ })
      remaining.splice(i, 1)
    }
  }

  #impact(
    projectile: ProjectileRecord,
    impact: { target: HitTarget | null; point: Vec3 },
    direction: Vec3,
  ) {
    this.onImpact?.(projectile, {
      projectile,
      target: impact.target,
      point: impact.point,
      direction,
    })
    this.events?.emit(WEAPON_EVENTS.PROJECTILE_IMPACTED, {
      weaponId: projectile.weaponId,
      point: impact.point,
      target: impact.target,
    })
  }

  /**
   * Remove every projectile without triggering impact effects.
   */
  reset() {
    this.projectiles.length = 0
  }

  dispose() {
    if (this.disposed) return
    this.reset()
    this.events = null
    this.world = null
    this.getEnemyViews = () => EMPTY_LIST
    this.onImpact = null
    this.disposed = true
  }
}
