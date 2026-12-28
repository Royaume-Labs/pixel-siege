import { clamp } from "@/shared/utils/math"
import { DAMAGE_TYPES, applyDamage, createDamageSource, resolveDamageAttacker } from "@/game/weapons/damage"
import { WEAPON_EVENTS } from "@/game/weapons/weapon-events"
import type { DamageSource, DamageTarget } from "@/game/weapons/damage"
import type { ExplosionSpec, Vec3 } from "@/game/weapons/types"
import type { EventEmitter } from "@/game/core/event-bus"
import type { Knockback } from "@/game/entities/actor"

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

export interface ExplosionSystemOptions {
  events?: EventEmitter | null
  getEnemies?: () => Iterable<ExplosionTarget>
  getPlayer?: () => ExplosionTarget | null
}

export interface ActorBlastHit {
  actor: ExplosionTarget
  damage: number
  killed: boolean
}

export interface ExplosionSummary {
  hits: ActorBlastHit[]
  playerHit: ActorBlastHit | null
}

/**
 * Explosions and their effect on the actors, each hit once at most.
 *
 * Damage falls with the distance, down to a quarter for an enemy and a fifth for
 * the player, and enemies are pushed away.
 */
export class ExplosionSystem {
  declare disposed: boolean
  declare getPlayer: () => ExplosionTarget | null
  declare events: EventEmitter | null
  declare hitScratch: Set<ExplosionTarget>
  declare getEnemies: () => Iterable<ExplosionTarget>
  /**
   * @param options.getEnemies Enemies the blast can hit.
   * @param options.getPlayer Player, if any.
   */
  constructor({ events = null, getEnemies = () => EMPTY_LIST, getPlayer = () => null }: ExplosionSystemOptions = {}) {
    this.events = events
    this.getEnemies = getEnemies
    this.getPlayer = getPlayer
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
    source = null,
  }: Omit<ExplosionSpec, "damageEnemies" | "damagePlayer"> & Partial<ExplosionSpec>): ExplosionSummary {
    if (!Number.isFinite(radius) || radius <= 0) {
      throw new RangeError("Explosion radius must be a positive finite number")
    }

    const attacker = resolveDamageAttacker(source)
    const explosionSource = createDamageSource({
      attacker,
      weaponId: (source as Partial<DamageSource> | null)?.weaponId ?? null,
      rarity: (source as Partial<DamageSource> | null)?.rarity ?? null,
      critical: (source as Partial<DamageSource> | null)?.critical ?? false,
      damageType: DAMAGE_TYPES.EXPLOSION,
    })

    const summary: ExplosionSummary = {
      hits: [],
      playerHit: null,
    }
    const hitSet = this.hitScratch
    hitSet.clear()

    if (damageEnemies > 0) {
      const enemies = [...this.getEnemies()]

      for (const enemy of enemies) {
        if (!enemy || enemy.alive === false || hitSet.has(enemy)) continue
        if (typeof enemy.isImmune === "function" && enemy.isImmune()) continue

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
        const applied = applyDamage(enemy, damageEnemies * falloff, explosionSource)
        const killed = wasAlive && isDead(enemy)

        if (!killed && enemy.knock !== undefined) {
          const inv = 1 / (distance || 1)
          enemy.knock = { x: dx * inv * 7 * falloff, z: dz * inv * 7 * falloff, t: 0.25 }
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
          const applied = applyDamage(player, damagePlayer * falloff, explosionSource)
          summary.playerHit = { actor: player, damage: applied, killed: wasAlive && isDead(player) }
        }
      }
    }

    this.events?.emit(WEAPON_EVENTS.EXPLOSION, { x, y, z, radius, source: explosionSource, hits: summary.hits.length, playerHit: summary.playerHit !== null })
    return summary
  }

  reset() {
    this.hitScratch.clear()
  }

  dispose() {
    if (this.disposed) return

    this.reset()
    this.events = null
    this.getEnemies = () => EMPTY_LIST
    this.getPlayer = () => null
    this.disposed = true
  }
}
