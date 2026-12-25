/**
 * Built-in payload capabilities.
 *
 * Contract (`CAPABILITY_KINDS.PAYLOAD`): `apply(context, config, hit)`.
 * A payload receives the hit descriptor built by the delivery
 * (`{ target, point, direction, amount, knockback, source, weaponId }`) and
 * only acts through the combat context, so every gameplay effect stays
 * routed through the systems that own it.
 */

import type {
  CapabilityConfig,
  CombatContext,
  HitDescriptor,
  HitTarget,
} from '../types.ts'
import type { BindConfig } from './status.ts'

export interface DamagePayloadConfig extends CapabilityConfig {
  minDamage?: number
}

export interface ExplodePayloadConfig extends CapabilityConfig {
  radius?: number
  damageFactor?: number
  damagePlayer?: number
  damageWorld?: number
}

export interface BindPayloadConfig extends CapabilityConfig, BindConfig {
  status?: string
}

export interface KnockbackPayloadConfig extends CapabilityConfig {
  strength?: number
  duration?: number
}

/** Legacy damage payload: routes `hit.amount` through `Actor.isAttacked`. */
export const damagePayload = Object.freeze({
  apply(
    context: Pick<CombatContext, 'applyDamage'>,
    config: DamagePayloadConfig = {},
    hit: Pick<HitDescriptor, 'target' | 'source' | 'damageType'> & {
      amount: number
    },
  ) {
    if (!hit.target || !(hit.amount > 0)) return { applied: 0, killed: false }
    if (typeof hit.target.isImmune === 'function' && hit.target.isImmune()) {
      return { applied: 0, killed: false }
    }
    // Legacy `damageEnemy`: `dmg = Math.max(1, dmg)`.
    const amount = Math.max(config.minDamage ?? 1, hit.amount)
    const wasAlive = hit.target.alive !== false
    const applied = context.applyDamage(hit.target, amount, {
      source: hit.source,
      damageType: hit.damageType,
    })
    return {
      applied,
      killed: wasAlive && hit.target.alive === false,
    }
  },
})

/**
 * Area damage payload. Used by rockets (and by the legacy explosive rounds
 * mod through the hitscan delivery) to trigger an explosion at the impact
 * point.
 */
export const explodePayload = Object.freeze({
  apply(
    context: Pick<CombatContext, 'explode'>,
    config: ExplodePayloadConfig = {},
    hit: Pick<HitDescriptor, 'point' | 'source'> & { amount: number },
  ) {
    const point = hit.point
    if (!point) return { exploded: false }
    context.explode({
      x: point.x,
      y: point.y,
      z: point.z,
      radius: config.radius ?? 2.4,
      damageEnemies: hit.amount * (config.damageFactor ?? 1),
      damagePlayer: config.damagePlayer ?? 0,
      damageWorld: config.damageWorld ?? 0,
      source: hit.source,
    })
    return { exploded: true }
  },
})

/**
 * Binding payload: attaches a wrapping / binding status effect to the target.
 * The status capability owns the buildup, movement restriction and expiry
 * rules; the definition only chooses how much buildup each hit adds.
 */
export const bindPayload = Object.freeze({
  apply(
    context: Pick<CombatContext, 'applyStatus'>,
    config: BindPayloadConfig = {},
    hit: Pick<HitDescriptor, 'target' | 'source' | 'weaponId'>,
  ) {
    if (!hit.target) return { statusApplied: false }
    context.applyStatus(hit.target, config.status ?? 'bind', config, {
      buildup: config.buildup,
      source: hit.source,
      weaponId: hit.weaponId,
    })
    return { statusApplied: true }
  },
})

/**
 * Knockback payload: pushes the target away along the hit direction. Used by
 * the legacy melee arc (`melee.knock = 9`, `t = 0.18`).
 */
export const knockbackPayload = Object.freeze({
  apply(
    context: Pick<CombatContext, 'knockback'>,
    config: KnockbackPayloadConfig = {},
    hit: Pick<HitDescriptor, 'target' | 'knockback'>,
  ) {
    if (!hit.target || !hit.knockback) return { knocked: false }
    const strength = config.strength ?? 0
    context.knockback(
      hit.target,
      hit.knockback.x * strength,
      hit.knockback.z * strength,
      config.duration ?? 0.18,
    )
    return { knocked: true }
  },
})

export interface AreaPayloadConfig extends CapabilityConfig {
  radius?: number
  /** Status given to every enemy around the hit. */
  status?: string
  duration?: number
  /** Share of the hit dealt to the neighbours of the target. */
  damageFactor?: number
  buildup?: number
  damage?: number
}

type AreaContext = Pick<
  CombatContext,
  'enemies' | 'applyStatus' | 'applyDamage'
>
type AreaHit = Pick<HitDescriptor, 'target' | 'point' | 'source'> & {
  amount: number
}

/** What a cloud or a splash does around its hit point. */
export const areaPayload = Object.freeze({
  apply(context: AreaContext, config: AreaPayloadConfig = {}, hit: AreaHit) {
    const { point } = hit
    if (!point) return { statusApplied: false }
    const radius = config.radius ?? 3
    let statusApplied = false
    let applied = 0
    let killed = false
    for (const view of context.enemies) {
      const target = view.actor
      if (view.dead || !target) continue
      const distance = Math.hypot(view.x - point.x, view.z - point.z)
      if (distance > radius + view.radius) continue
      if (config.status) {
        context.applyStatus(target, config.status, config, {
          buildup: config.buildup as number | undefined,
          source: hit.source,
        })
        statusApplied = true
      }
      // The target itself already took the direct hit.
      if (config.damageFactor && target !== hit.target) {
        applied += context.applyDamage(
          target,
          hit.amount * config.damageFactor,
          { source: hit.source },
        )
        if (target.alive === false) killed = true
      }
    }
    return { statusApplied, applied, killed }
  },
})

export interface PushPayloadConfig extends CapabilityConfig {
  radius?: number
  strength?: number
}

/** A blast of air: everyone around flies away, the shooter too. */
export const pushPayload = Object.freeze({
  apply(
    context: Pick<CombatContext, 'enemies' | 'knockback' | 'shooter'>,
    config: PushPayloadConfig = {},
    hit: Pick<HitDescriptor, 'point'>,
  ) {
    const { point } = hit
    if (!point) return { knocked: false }
    const radius = config.radius ?? 6
    const strength = config.strength ?? 12
    let knocked = false
    const push = (target: unknown, x: number, z: number) => {
      const dx = x - point.x
      const dz = z - point.z
      const distance = Math.hypot(dx, dz)
      if (distance > radius || distance === 0) return
      const speed = strength * (1 - distance / (radius * 1.5))
      context.knockback(
        target as HitTarget,
        (dx / distance) * speed,
        (dz / distance) * speed,
        0.35,
      )
      knocked = true
    }
    for (const view of context.enemies) {
      if (!view.dead && view.actor) push(view.actor, view.x, view.z)
    }
    const { position } = context.shooter
    push(context.shooter, position.x, position.z)
    return { knocked }
  },
})

/** Built-in payload capabilities, keyed by capability id. */
export const BUILTIN_PAYLOADS = Object.freeze({
  damage: damagePayload,
  explode: explodePayload,
  bind: bindPayload,
  knockback: knockbackPayload,
  area: areaPayload,
  push: pushPayload,
})
