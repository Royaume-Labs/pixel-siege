import { WORLD_HALF_EXTENT } from '../../world/world-constants.ts'
import { WEAPON_EVENTS } from '../../weapons/weapon-events.ts'
import type {
  EnemyView,
  HitTarget,
  ProjectileSpec,
  Vec3,
} from '../../weapons/types.ts'
import type { EventEmitter } from '../../core/event-bus.ts'
import type { CombatWorld } from './combat-system.ts'

const EMPTY_LIST = Object.freeze([])
/** Where a target stands, when it is something that moves. */
function positionOf(target: HitTarget | null | undefined): Vec3 | undefined {
  return (target as { position?: Vec3 } | null | undefined)?.position
}

/** Share of its speed a bouncing round keeps. */
const BOUNCE_KEPT = 0.6
/** Metres of a planted blade left sticking out of what it hit. */
const LODGE_PROUD = 0.2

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
  /** Seconds it stays on what it touches before bursting. */
  stick?: number
  /** Bursts when its thrower says so. */
  remote?: boolean
  bounces?: number
  proximity?: number
  /** Seconds it stays planted once it has hit, without bursting. */
  lodge?: number
  /** Another player's round: only shown here, it hurts nothing. */
  ghost?: boolean
  stuck?: {
    target: HitTarget | null
    offset: Vec3
    /** Heading it flew in, for the view. */
    yaw: number
  }
}

export interface ProjectileImpact {
  projectile: ProjectileRecord
  target: HitTarget | null
  point: Vec3
  direction: Vec3
}

export interface ProjectileSystemOptions {
  events?: EventEmitter | null
  world?: CombatWorld | null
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
  declare world: CombatWorld | null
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
      stick: spec.stick,
      remote: spec.remote,
      bounces: spec.bounces,
      proximity: spec.proximity,
      lodge: spec.lodge,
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
      if (projectile.stuck) {
        this.#holdStuck(projectile)
        if (projectile.lodge) {
          // A planted blade leaves with the body it is in.
          const gone = projectile.stuck.target?.alive === false
          if (projectile.life <= 0 || gone) remaining.splice(i, 1)
        } else if (projectile.life <= 0 || this.#trodden(projectile)) {
          this.#burst(i)
        }
        continue
      }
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
      /** Distance travelled along the step when something was touched. */
      let reach = step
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
          reach = Math.min(step, worldHit.t)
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
          reach = Math.min(step, enemyHit.t)
          impact = {
            target: view.actor ?? (view as HitTarget),
            point: { x: projectile.x, y: projectile.y, z: projectile.z },
          }
        }
      }

      if (!impact) continue

      // A bouncing round leaves the ground again instead of bursting.
      if (
        projectile.bounces &&
        !impact.target &&
        projectile.y < projectile.minY &&
        projectile.life > 0
      ) {
        projectile.bounces -= 1
        projectile.y = projectile.minY
        projectile.vy = Math.abs(projectile.vy) * BOUNCE_KEPT
        projectile.vx *= BOUNCE_KEPT
        projectile.vz *= BOUNCE_KEPT
        continue
      }

      // A blade hurts once, then stays where it went in.
      if (projectile.lodge && projectile.life > 0) {
        reach -= LODGE_PROUD
        const point = {
          x: prevX + dirX * reach,
          y: Math.max(prevY + dirY * reach, projectile.minY),
          z: prevZ + dirZ * reach,
        }
        const direction = { x: dirX, y: dirY, z: dirZ }
        this.#impact(projectile, { target: impact.target, point }, direction)
        this.#plant(projectile, impact.target, point, direction)
        projectile.life = projectile.lodge
        continue
      }

      // A sticking charge stops just short of what it touched.
      if (projectile.stick && projectile.life > 0) {
        const { target } = impact
        this.#plant(
          projectile,
          target,
          { x: prevX, y: Math.max(prevY, projectile.minY), z: prevZ },
          { x: dirX, y: dirY, z: dirZ },
        )
        projectile.life = projectile.stick
        continue
      }

      this.#impact(projectile, impact, { x: dirX, y: dirY, z: dirZ })
      remaining.splice(i, 1)
    }
  }

  /** Take away the planted rounds standing around a point. */
  clearStuck(x: number, y: number, z: number, reach = 1) {
    this.projectiles = this.projectiles.filter(
      (round) =>
        !round.stuck ||
        Math.hypot(round.x - x, round.y - y, round.z - z) > reach,
    )
  }

  /**
   * Burst every remote charge already in place.
   *
   * @returns Whether there was one.
   */
  detonate(attacker: unknown): boolean {
    let any = false
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const projectile = this.projectiles[i]
      if (!projectile.remote || !projectile.stuck) continue
      const source = projectile.source as { attacker?: unknown } | null
      if (source?.attacker !== attacker) continue
      this.#burst(i)
      any = true
    }
    return any
  }

  #plant(
    projectile: ProjectileRecord,
    target: HitTarget | null,
    { x, y, z }: Vec3,
    direction: Vec3,
  ) {
    Object.assign(projectile, { x, y, z, vx: 0, vy: 0, vz: 0 })
    const at = positionOf(target)
    projectile.stuck = {
      target: at ? target : null,
      offset: at
        ? { x: x - at.x, y: y - at.y, z: z - at.z }
        : { x: 0, y: 0, z: 0 },
      yaw: Math.atan2(direction.x, direction.z),
    }
  }

  #holdStuck(projectile: ProjectileRecord) {
    const { target, offset } = projectile.stuck!
    const at = target?.alive === false ? null : positionOf(target)
    if (!at) return
    projectile.x = at.x + offset.x
    projectile.y = at.y + offset.y
    projectile.z = at.z + offset.z
  }

  /** Whether a monster came close enough to a waiting trap. */
  #trodden({ proximity, x, z }: ProjectileRecord): boolean {
    return (
      !!proximity &&
      this.getEnemyViews().some(
        (view) =>
          !view.dead &&
          Math.hypot(view.x - x, view.z - z) <= proximity + view.radius,
      )
    )
  }

  /** Burst a stuck charge where it is. */
  #burst(index: number) {
    const projectile = this.projectiles[index]
    const { x, y, z } = projectile
    this.#impact(
      projectile,
      { target: projectile.stuck?.target ?? null, point: { x, y, z } },
      { x: 0, y: 1, z: 0 },
    )
    this.projectiles.splice(index, 1)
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
