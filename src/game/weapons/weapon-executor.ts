import { CAPABILITY_KINDS } from "@/game/weapons/capability-registry"
import { DAMAGE_TYPES } from "@/game/weapons/damage"
import type { WeaponRegistry } from "@/game/weapons/weapon-registry"
import type { WeaponRuntime } from "@/game/weapons/weapon-runtime"
import type { CapabilityDescriptor, CombatContext, DeliveryResult, HitDescriptor, PayloadSummary, Shot, ShotContext } from "@/game/weapons/types"
import { pierceChance, tuneFactor } from "@/game/data/stations"
import { spreadMultiplier, weaponDamage } from "@/game/weapons/weapon-modifiers"

/**
 * Damage type attached to a hit for each built-in delivery. Custom deliveries
 * can pass their own `damageType` in the hit descriptor.
 */
export const DELIVERY_DAMAGE_TYPES: Readonly<Record<string, string>> = Object.freeze({
  hitscan: DAMAGE_TYPES.HITSCAN,
  melee: DAMAGE_TYPES.MELEE,
  projectile: DAMAGE_TYPES.PROJECTILE,
  "chain-lightning": DAMAGE_TYPES.CHAIN,
})

/**
 * Executes one weapon shot through the capability pipeline.
 *
 * Pipeline:
 * 1. build the shot descriptor from the runtime (damage with rarity and mods,
 *    spread, pellets, pierce, payloads, presentation beam);
 * 2. run the definition modifiers, then the dynamic modifiers supplied by the
 *    combat context (mod-driven, e.g. explosive rounds);
 * 3. run the delivery capability, which performs hit detection and calls back
 *    the context to apply payloads;
 * 4. return the delivery result with the shot descriptor.
 *
 * The executor is stateless: every per-shot value lives in plain descriptors
 * passed to capabilities, so a new capability plugs in without touching this
 * class.
 */
export class WeaponExecutor {
  declare registry: WeaponRegistry
  constructor({ registry }: { registry?: WeaponRegistry } = {}) {
    if (!registry) {
      throw new TypeError("WeaponExecutor requires a weapon registry")
    }

    this.registry = registry
  }

  /**
   * Build the shot descriptor for a runtime instance.
   */
  buildShot(runtime: WeaponRuntime, context: ShotContext): Shot {
    const definition = runtime.definition
    const stats = definition.stats
    const mods = context.mods ?? []
    const deliveryType = definition.delivery.type
    const fought = runtime.effective
    const shot: Shot = {
      weaponId: definition.id,
      definition,
      stats,
      damage: weaponDamage(runtime, mods) * (context.damageScale ?? 1),
      spread: (stats.spread ?? 0) * spreadMultiplier(mods) * tuneFactor(fought, "accuracy"),
      pellets: Math.max(1, stats.pellets ?? 1),
      pierce: stats.pierce ?? 0,
      pierceTune: Math.max(0, fought.pierce ?? 0),
      pierceChance: pierceChance(fought),
      yaw: context.yaw,
      pitch: context.pitch,
      rayOrigin: context.rayOrigin,
      muzzle: context.muzzle,
      payload: definition.payload,
      source: context.source,
      beam: definition.presentation.beam ?? null,
      damageType: (definition.delivery.damageType as string | undefined) ?? DELIVERY_DAMAGE_TYPES[deliveryType] ?? DAMAGE_TYPES.HITSCAN,
      explosiveRound: null,
      falloff: null,
    }

    const capabilities = this.registry.capabilities

    for (const modifier of definition.modifiers) {
      capabilities.require(CAPABILITY_KINDS.MODIFIER, modifier.type).apply(shot, modifier, context)
    }

    for (const modifier of context.dynamicModifiers ?? []) {
      capabilities.require(CAPABILITY_KINDS.MODIFIER, modifier.type).apply(shot, modifier, context)
    }

    return shot
  }

  /**
   * Execute one shot of the runtime weapon.
   *
   * @param context Combat context built by the combat system.
   */
  execute(
    runtime: WeaponRuntime,
    context: CombatContext,
  ): DeliveryResult & {
    hit: boolean
    killed: boolean
    shot: Shot
  } {
    const shot = this.buildShot(runtime, context)
    const delivery = this.registry.capabilities.require(CAPABILITY_KINDS.DELIVERY, runtime.definition.delivery.type)
    const result: DeliveryResult = delivery.execute(context, runtime.definition.delivery, shot) ?? {}
    return {
      hit: Boolean(result.hit),
      killed: Boolean(result.killed),
      ...result,
      shot,
    }
  }

  /**
   * Apply a payload list to a hit descriptor through the registered payload
   * capabilities. This is the only place gameplay effects (damage, explosion,
   * knockback) are triggered.
   */
  applyPayloads(payloads: readonly CapabilityDescriptor[], context: CombatContext, hit: HitDescriptor): PayloadSummary {
    let applied = 0
    let killed = false
    let any = false
    let exploded = false
    let knocked = false
    const capabilities = this.registry.capabilities

    for (const descriptor of payloads) {
      const handler = capabilities.require(CAPABILITY_KINDS.PAYLOAD, descriptor.type)
      const result = handler.apply(context, descriptor, hit)

      if (!result) continue

      if (result.killed) killed = true
      if (result.exploded) exploded = true
      if (result.knocked) knocked = true
      if (result.applied) applied += result.applied

      if (result.applied || result.killed || result.exploded || result.knocked) {
        any = true
      }
    }

    return { applied, killed, any, exploded, knocked }
  }
}
