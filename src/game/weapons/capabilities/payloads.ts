/**
 * Built-in payload capabilities.
 *
 * Contract (`CAPABILITY_KINDS.PAYLOAD`): `apply(context, config, hit)`.
 * A payload receives the hit descriptor built by the delivery
 * (`{ target, point, direction, amount, knockback, source, weaponId }`) and
 * only acts through the combat context, so every gameplay effect stays
 * routed through the systems that own it.
 */

import { DAMAGE_TYPES } from "@/game/weapons/damage"
import type { CapabilityConfig, CombatContext, HitDescriptor } from "@/game/weapons/types"

export interface DamagePayloadConfig extends CapabilityConfig {
  minDamage?: number
}

export interface ExplodePayloadConfig extends CapabilityConfig {
  radius?: number
  damageFactor?: number
  damagePlayer?: number
}

export interface KnockbackPayloadConfig extends CapabilityConfig {
  strength?: number
  duration?: number
}

/** What a hit crosses on a body: bullets alone tear bodies, and only those with parts. */
const woundOf = (hit: Pick<HitDescriptor, "target" | "point" | "direction" | "damageType">) => {
  const { target, point, direction, damageType } = hit

  if (!target?.locateHit || !target.wound || !point || !direction) return null
  if (damageType !== DAMAGE_TYPES.HITSCAN && damageType !== DAMAGE_TYPES.PROJECTILE) return null

  return target.locateHit(point, direction)
}

/** Damage, through `Actor.isAttacked`: more in the head, less in a limb, and tearing what it reaches. */
export const damagePayload = Object.freeze({
  apply(
    context: Pick<CombatContext, "applyDamage">,
    config: DamagePayloadConfig = {},
    hit: Pick<HitDescriptor, "target" | "source" | "damageType" | "point" | "direction"> & { amount: number },
  ) {
    if (!hit.target || !(hit.amount > 0)) return { applied: 0, killed: false }
    if (typeof hit.target.isImmune === "function" && hit.target.isImmune()) {
      return { applied: 0, killed: false }
    }

    const wound = woundOf(hit)
    // A hit always costs at least one point.
    const amount = Math.max(config.minDamage ?? 1, hit.amount * (wound?.factor ?? 1))
    const wasAlive = hit.target.alive !== false
    const applied = context.applyDamage(hit.target, amount, { source: hit.source, damageType: hit.damageType })
    // After the damage: a part comes off whole only of a body the shot killed.
    if (wound) hit.target.wound?.(wound, applied, hit.source)
    return {
      applied,
      killed: wasAlive && hit.target.alive === false,
    }
  },
})

/** Explosion at the impact point. */
export const explodePayload = Object.freeze({
  apply(context: Pick<CombatContext, "explode">, config: ExplodePayloadConfig = {}, hit: Pick<HitDescriptor, "point" | "source"> & { amount: number }) {
    const point = hit.point

    if (!point) return { exploded: false }

    context.explode({
      x: point.x,
      y: point.y,
      z: point.z,
      radius: config.radius ?? 2.4,
      damageEnemies: hit.amount * (config.damageFactor ?? 1),
      damagePlayer: config.damagePlayer ?? 0,
      source: hit.source,
    })
    return { exploded: true }
  },
})

/** Pushes the target away along the hit direction. */
export const knockbackPayload = Object.freeze({
  apply(context: Pick<CombatContext, "knockback">, config: KnockbackPayloadConfig = {}, hit: Pick<HitDescriptor, "target" | "knockback">) {
    if (!hit.target || !hit.knockback) return { knocked: false }

    const strength = config.strength ?? 0
    context.knockback(hit.target, hit.knockback.x * strength, hit.knockback.z * strength, config.duration ?? 0.18)
    return { knocked: true }
  },
})

/** Built-in payload capabilities, keyed by capability id. */
export const BUILTIN_PAYLOADS = Object.freeze({ damage: damagePayload, explode: explodePayload, knockback: knockbackPayload })
