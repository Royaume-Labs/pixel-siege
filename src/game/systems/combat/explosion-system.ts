import {
  DAMAGE_TYPES,
  applyDamage,
  createDamageSource,
  resolveDamageAttacker,
} from '../../weapons/damage.ts'
import { WEAPON_EVENTS } from '../../weapons/weapon-events.ts'

function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value
}

const EMPTY_LIST = Object.freeze([])

/**
 * Explosions and their interaction with actors and the environment.
 *
 * Preserves the legacy `explode(x, y, z, radius, dmgE, dmgP, dmgW)`:
 * - enemies inside `radius + radius` take `dmgE * falloff` with
 *   `falloff = clamp(1 - d / (radius + radius), 0.25, 1)` and a knockback of
 *   `7 * falloff`;
 * - the player inside `radius` takes `dmgP * clamp(1 - d / radius, 0.2, 1)`
 *   (2D distance);
 * - destructible colliders within `radius * 0.95` take
 *   `dmgW * clamp(1 - d / radius, 0.2, 1)` through the injected
 *   `damageCollider` extension point.
 *
 * Every actor is hit at most once per explosion (a `Set` guards the loop) and
 * all damage goes through `Actor.isAttacked`. Collider destruction, barrel
 * chains and terrain damage are extension points: the system calls the
 * injected hook, it never mutates colliders itself.
 */
export class ExplosionSystem {
  declare disposed: any
  declare damageCollider: null
  declare getPlayer: () => null
  declare world: null
  declare events: null
  declare hitScratch: Set<unknown>
  declare getEnemies: () => Iterable<object>
  /**
   * @param {object} [options]
   * @param {{ emit: (eventName: string, payload: unknown) => void }} [options.events]
   * @param {{ colliders: readonly object[] }|null} [options.world]
   * @param {() => Iterable<object>} [options.getEnemies] Actors hit by enemy
   *   damage (legacy `ENEMIES`).
   * @param {() => object|null} [options.getPlayer] Player actor, if any.
   * @param {(collider: object, damage: number, point: { x: number, y: number, z: number }, source: unknown) => void} [options.damageCollider]
   *   Extension point for damageable environment objects (crates, barrels,
   *   future destructible terrain). Defaults to a no-op.
   */
  constructor({
    events = null,
    world = null,
    getEnemies = () => EMPTY_LIST,
    getPlayer = () => null,
    damageCollider = null,
  }: { events?: { emit: (eventName: string, payload: unknown) => void }; world?: { colliders: readonly object[] } | null; getEnemies?: () => Iterable<object>; getPlayer?: () => object | null; damageCollider?: (collider: object, damage: number, point: { x: number; y: number; z: number }, source: unknown) => void } = {}) {
    if (damageCollider !== null && typeof damageCollider !== 'function') {
      throw new TypeError('ExplosionSystem damageCollider must be a function')
    }
    this.events = events
    this.world = world
    this.getEnemies = getEnemies
    this.getPlayer = getPlayer
    this.damageCollider = damageCollider
    this.hitScratch = new Set()
    this.disposed = false
  }

  /**
   * Run one explosion and return a summary of what was hit.
   *
   * @param {object} spec
   * @param {number} spec.x
   * @param {number} spec.y
   * @param {number} spec.z
   * @param {number} spec.radius
   * @param {number} [spec.damageEnemies]
   * @param {number} [spec.damagePlayer]
   * @param {number} [spec.damageWorld]
   * @param {object|null} [spec.source] Structured damage source or actor.
   * @returns {{ hits: object[], playerHit: object|null, colliders: object[] }}
   */
  explode({
    x,
    y,
    z,
    radius,
    damageEnemies = 0,
    damagePlayer = 0,
    damageWorld = 0,
    source = null,
  }: { x: number; y: number; z: number; radius: number; damageEnemies?: number; damagePlayer?: number; damageWorld?: number; source?: object | null }): { hits: object[]; playerHit: object | null; colliders: object[] } {
    if (!Number.isFinite(radius) || radius <= 0) {
      throw new RangeError('Explosion radius must be a positive finite number')
    }
    const attacker = resolveDamageAttacker(source)
    const explosionSource = createDamageSource({
      attacker,
      weaponId: source?.weaponId ?? null,
      rarity: source?.rarity ?? null,
      damageType: DAMAGE_TYPES.EXPLOSION,
    })

    const summary = { hits: [], playerHit: null, colliders: [] }
    const hitSet = this.hitScratch
    hitSet.clear()

    if (damageEnemies > 0) {
      const enemies = [...this.getEnemies()]
      for (const enemy of enemies) {
        if (!enemy || enemy.alive === false || hitSet.has(enemy)) continue
        if (typeof enemy.isImmune === 'function' && enemy.isImmune()) continue
        const position = enemy.position
        const height = enemy.height ?? 0
        const actorRadius = enemy.radius ?? 0
        const dx = position.x - x
        const dz = position.z - z
        const dy = position.y + height * 0.4 - y
        const distance = Math.hypot(dx, dz, dy)
        if (distance >= radius + actorRadius) continue
        hitSet.add(enemy)
        const falloff = clamp(1 - distance / (radius + actorRadius), 0.25, 1)
        const wasAlive = enemy.alive !== false
        const applied = applyDamage(
          enemy,
          damageEnemies * falloff,
          explosionSource,
        )
        const killed = wasAlive && enemy.alive === false
        if (!killed && enemy.knock !== undefined) {
          const inv = 1 / (distance || 1)
          enemy.knock = {
            x: dx * inv * 7 * falloff,
            z: dz * inv * 7 * falloff,
            t: 0.25,
          }
        }
        summary.hits.push({ actor: enemy, damage: applied, killed })
      }
    }

    if (damagePlayer > 0) {
      const player = this.getPlayer()
      if (player && player.alive !== false) {
        const px = player.position.x - x
        const pz = player.position.z - z
        const distance = Math.hypot(px, pz)
        if (distance < radius) {
          const falloff = clamp(1 - distance / radius, 0.2, 1)
          const wasAlive = player.alive !== false
          const applied = applyDamage(
            player,
            damagePlayer * falloff,
            explosionSource,
          )
          summary.playerHit = {
            actor: player,
            damage: applied,
            killed: wasAlive && player.alive === false,
          }
        }
      }
    }

    if (damageWorld > 0 && this.damageCollider) {
      const colliders = this.world?.colliders ?? EMPTY_LIST
      const snapshot = [...colliders]
      for (const collider of snapshot) {
        if (!collider || !collider.alive || !collider.destructible) continue
        const cx = clamp(x, collider.minx, collider.maxx)
        const cy = clamp(y, collider.miny, collider.maxy)
        const cz = clamp(z, collider.minz, collider.maxz)
        const distance = Math.hypot(cx - x, cy - y, cz - z)
        if (distance >= radius * 0.95) continue
        const falloff = clamp(1 - distance / radius, 0.2, 1)
        this.damageCollider(
          collider,
          damageWorld * falloff,
          { x: cx, y: cy, z: cz },
          explosionSource,
        )
        summary.colliders.push({ collider, damage: damageWorld * falloff })
      }
    }

    this.events?.emit(WEAPON_EVENTS.EXPLOSION, {
      x,
      y,
      z,
      radius,
      source: explosionSource,
      hits: summary.hits.length,
      playerHit: summary.playerHit !== null,
    })
    return summary
  }

  reset() {
    this.hitScratch.clear()
  }

  dispose() {
    if (this.disposed) return
    this.reset()
    this.events = null
    this.world = null
    this.getEnemies = () => EMPTY_LIST
    this.getPlayer = () => null
    this.damageCollider = null
    this.disposed = true
  }
}
