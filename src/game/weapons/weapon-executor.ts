import { CAPABILITY_KINDS } from './capability-registry.ts'
import { DAMAGE_TYPES } from './damage.ts'
import { spreadMultiplier, weaponDamage } from './weapon-modifiers.ts'

/**
 * Damage type attached to a hit for each built-in delivery. Custom deliveries
 * can pass their own `damageType` in the hit descriptor.
 */
export const DELIVERY_DAMAGE_TYPES = Object.freeze({
  hitscan: DAMAGE_TYPES.HITSCAN,
  melee: DAMAGE_TYPES.MELEE,
  projectile: DAMAGE_TYPES.PROJECTILE,
  'flame-cone': DAMAGE_TYPES.FIRE,
  'chain-lightning': DAMAGE_TYPES.CHAIN,
})

/**
 * Executes one weapon shot through the capability pipeline of the SDK.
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
  declare registry: import("C:/Users/steel/Documents/Developpement/misc/pixel-siege/.claude/worktrees/ts/src/game/weapons/weapon-registry").WeaponRegistry
  /**
   * @param {object} options
   * @param {import('./weapon-registry.ts').WeaponRegistry} options.registry
   */
  constructor({ registry }: { registry: import('./weapon-registry.ts').WeaponRegistry } = {}) {
    if (!registry) {
      throw new TypeError('WeaponExecutor requires a weapon registry')
    }
    this.registry = registry
  }

  /**
   * Build the shot descriptor for a runtime instance.
   *
   * @param {import('./weapon-runtime.ts').WeaponRuntime} runtime
   * @param {object} context Combat context.
   * @returns {object}
   */
  buildShot(runtime: import('./weapon-runtime.ts').WeaponRuntime, context: object): object {
    const definition = runtime.definition
    const stats = definition.stats
    const mods = context.mods ?? []
    const deliveryType = definition.delivery.type
    const shot = {
      weaponId: definition.id,
      definition,
      stats,
      damage: weaponDamage(runtime, mods),
      spread: (stats.spread ?? 0) * spreadMultiplier(mods),
      pellets: Math.max(1, stats.pellets ?? 1),
      pierce: stats.pierce ?? 0,
      yaw: context.yaw,
      pitch: context.pitch,
      rayOrigin: context.rayOrigin,
      muzzle: context.muzzle,
      payload: definition.payload,
      source: context.source,
      beam: definition.presentation.beam ?? null,
      damageType:
        definition.delivery.damageType ??
        DELIVERY_DAMAGE_TYPES[deliveryType] ??
        DAMAGE_TYPES.HITSCAN,
      explosiveRound: null,
      falloff: null,
    }

    const capabilities = this.registry.capabilities
    for (const modifier of definition.modifiers) {
      capabilities
        .require(CAPABILITY_KINDS.MODIFIER, modifier.type)
        .apply(shot, modifier, context)
    }
    for (const modifier of context.dynamicModifiers ?? []) {
      capabilities
        .require(CAPABILITY_KINDS.MODIFIER, modifier.type)
        .apply(shot, modifier, context)
    }

    return shot
  }

  /**
   * Execute one shot of the runtime weapon.
   *
   * @param {import('./weapon-runtime.ts').WeaponRuntime} runtime
   * @param {object} context Combat context built by the combat system.
   * @returns {{ hit: boolean, killed: boolean, shot: object }}
   */
  execute(runtime: import('./weapon-runtime.ts').WeaponRuntime, context: object): {
    seen: any; hit: boolean; killed: boolean; shot: object 
} {
    const shot = this.buildShot(runtime, context)
    const delivery = this.registry.capabilities.require(
      CAPABILITY_KINDS.DELIVERY,
      runtime.definition.delivery.type,
    )
    const result =
      delivery.execute(context, runtime.definition.delivery, shot) ?? {}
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
   * status, knockback) are triggered.
   *
   * @param {readonly object[]} payloads
   * @param {object} context Combat context.
   * @param {object} hit Hit descriptor.
   * @returns {{ applied: number, killed: boolean, any: boolean, exploded: boolean, statusApplied: boolean, knocked: boolean }}
   */
  applyPayloads(payloads: readonly object[], context: object, hit: object): { applied: number; killed: boolean; any: boolean; exploded: boolean; statusApplied: boolean; knocked: boolean } {
    let applied = 0
    let killed = false
    let any = false
    let exploded = false
    let statusApplied = false
    let knocked = false
    const capabilities = this.registry.capabilities

    for (const descriptor of payloads) {
      const handler = capabilities.require(
        CAPABILITY_KINDS.PAYLOAD,
        descriptor.type,
      )
      const result = handler.apply(context, descriptor, hit)
      if (!result) continue
      if (result.killed) killed = true
      if (result.exploded) exploded = true
      if (result.statusApplied) statusApplied = true
      if (result.knocked) knocked = true
      if (result.applied) applied += result.applied
      if (
        result.applied ||
        result.killed ||
        result.exploded ||
        result.statusApplied ||
        result.knocked
      ) {
        any = true
      }
    }

    return { applied, killed, any, exploded, statusApplied, knocked }
  }
}
