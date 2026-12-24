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

/** Built-in payload capabilities, keyed by capability id. */
export const BUILTIN_PAYLOADS = Object.freeze({
  damage: damagePayload,
  explode: explodePayload,
  bind: bindPayload,
  knockback: knockbackPayload,
})
