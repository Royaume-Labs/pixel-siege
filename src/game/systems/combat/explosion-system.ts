import {
  DAMAGE_TYPES,
  applyDamage,
  createDamageSource,
  resolveDamageAttacker,
} from '../../weapons/damage.ts'
import { WEAPON_EVENTS } from '../../weapons/weapon-events.ts'
import type { DamageSource, DamageTarget } from '../../weapons/damage.ts'
import type {
  CombatCollider,
  ExplosionSpec,
  Vec3,
} from '../../weapons/types.ts'
import type { EventEmitter } from '../../core/event-bus.ts'
import type { Knockback } from '../../entities/actor.ts'

function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value
}

/** A call, so that no earlier narrowing hides a death by this very blast. */
const isDead = (target: ExplosionTarget) => target.alive === false

const EMPTY_LIST = Object.freeze([])

/** An actor an explosion can hurt. */
export interface ExplosionTarget extends DamageTarget {
  alive?: boolean
  isImmune?(): boolean
  position: Vec3
  height?: number
  radius?: number
  knock?: Knockback | null
}

/** A collider with the vertical bounds the blast distance needs. */
export interface ExplosiveCollider extends CombatCollider {
  miny: number
  maxy: number
}

export type DamageCollider = (
  collider: ExplosiveCollider,
  damage: number,
  point: Vec3,
  source: unknown,
) => void

export interface ExplosionSystemOptions {
  events?: EventEmitter | null
  world?: { colliders: readonly ExplosiveCollider[] } | null
  getEnemies?: () => Iterable<ExplosionTarget>
  getPlayer?: () => ExplosionTarget | null
  damageCollider?: DamageCollider | null
}

export interface ActorBlastHit {
  actor: ExplosionTarget
  damage: number
  killed: boolean
}

export interface ExplosionSummary {
  hits: ActorBlastHit[]
  playerHit: ActorBlastHit | null
  colliders: { collider: ExplosiveCollider; damage: number }[]
}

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
  declare disposed: boolean
  declare damageCollider: DamageCollider | null
  declare getPlayer: () => ExplosionTarget | null
  declare world: { colliders: readonly ExplosiveCollider[] } | null
  declare events: EventEmitter | null
  declare hitScratch: Set<ExplosionTarget>
  declare getEnemies: () => Iterable<ExplosionTarget>
  /**
   * @param [options.getEnemies] Actors hit by enemy
   *   damage (legacy `ENEMIES`).
   * @param [options.getPlayer] Player actor, if any.
   * @param [options.damageCollider]
   *   Extension point for damageable environment objects (crates, barrels,
   *   future destructible terrain). Defaults to a no-op.
   */
  constructor({
    events = null,
    world = null,
    getEnemies = () => EMPTY_LIST,
    getPlayer = () => null,
    damageCollider = null,
  }: ExplosionSystemOptions = {}) {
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
   * @param [spec.source] Structured damage source or actor.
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
  }: Omit<ExplosionSpec, 'damageEnemies' | 'damagePlayer' | 'damageWorld'> &
    Partial<ExplosionSpec>): ExplosionSummary {
    if (!Number.isFinite(radius) || radius <= 0) {
      throw new RangeError('Explosion radius must be a positive finite number')
    }
    const attacker = resolveDamageAttacker(source)
    const explosionSource = createDamageSource({
      attacker,
      weaponId: (source as Partial<DamageSource> | null)?.weaponId ?? null,
      rarity: (source as Partial<DamageSource> | null)?.rarity ?? null,
      damageType: DAMAGE_TYPES.EXPLOSION,
    })

    const summary: ExplosionSummary = {
      hits: [],
      playerHit: null,
      colliders: [],
    }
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
        const wasAlive = !isDead(enemy)
        const applied = applyDamage(
          enemy,
          damageEnemies * falloff,
          explosionSource,
        )
        const killed = wasAlive && isDead(enemy)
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
          const wasAlive = !isDead(player)
          const applied = applyDamage(
            player,
            damagePlayer * falloff,
            explosionSource,
          )
          summary.playerHit = {
            actor: player,
            damage: applied,
            killed: wasAlive && isDead(player),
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
