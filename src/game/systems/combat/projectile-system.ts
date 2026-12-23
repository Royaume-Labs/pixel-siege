import { WORLD_HALF_EXTENT } from '../../world/world-constants.ts'
import { WEAPON_EVENTS } from '../../weapons/weapon-events.ts'

const EMPTY_LIST = Object.freeze([])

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
  declare projectiles: any
  declare onImpact: null
  declare world: null
  declare events: null
  declare disposed: boolean
  declare worldHalfExtent: number
  declare getEnemyViews: () => readonly object[]
  /**
   * @param {object} [options]
   * @param {{ emit: (eventName: string, payload: unknown) => void }} [options.events]
   * @param {{ rayWorld: Function, rayEnemies: Function }|null} [options.world]
   * @param {() => readonly object[]} [options.getEnemyViews] Targets passed to
   *   `rayEnemies` (`{ actor, x, y, z, radius, height, dead }`).
   * @param {(projectile: object, record: object) => void} [options.onImpact]
   * @param {number} [options.worldHalfExtent]
   */
  constructor({
    events = null,
    world = null,
    getEnemyViews = () => EMPTY_LIST,
    onImpact = null,
    worldHalfExtent = WORLD_HALF_EXTENT,
  }: { events?: { emit: (eventName: string, payload: unknown) => void }; world?: { rayWorld: Function; rayEnemies: Function } | null; getEnemyViews?: () => readonly object[]; onImpact?: (projectile: object, record: object) => void; worldHalfExtent?: number } = {}) {
    if (onImpact !== null && typeof onImpact !== 'function') {
      throw new TypeError('ProjectileSystem onImpact must be a function')
    }
    this.events = events
    this.world = world
    this.getEnemyViews = getEnemyViews
    this.onImpact = onImpact
    this.worldHalfExtent = worldHalfExtent
    /** @type {object[]} */
    this.projectiles = []
    this.disposed = false
  }

  /**
   * Spawn a projectile. The caller owns the spec; the system copies the
   * fields it needs into a runtime record.
   *
   * @param {object} spec
   * @returns {object} The runtime projectile record.
   */
  spawn(spec: object): object {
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
    }
    for (const field of ['x', 'y', 'z', 'vx', 'vy', 'vz']) {
      if (!Number.isFinite(record[field])) {
        throw new RangeError(`Projectile ${field} must be a finite number`)
      }
    }
    this.projectiles.push(record)
    return record
  }

  /**
   * Advance every projectile by `dt` seconds and resolve impacts.
   *
   * @param {number} dt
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
      let impact = null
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
            target: view.actor ?? view,
            point: { x: projectile.x, y: projectile.y, z: projectile.z },
          }
        }
      }

      if (!impact) continue

      const record = {
        projectile,
        target: impact.target,
        point: impact.point,
        direction: { x: dirX, y: dirY, z: dirZ },
      }
      this.onImpact?.(projectile, record)
      this.events?.emit(WEAPON_EVENTS.PROJECTILE_IMPACTED, {
        weaponId: projectile.weaponId,
        point: impact.point,
        target: impact.target,
      })
      remaining.splice(i, 1)
    }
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
