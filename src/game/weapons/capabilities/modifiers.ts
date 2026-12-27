/**
 * Built-in shot modifier capabilities.
 *
 * Contract (`CAPABILITY_KINDS.MODIFIER`): `apply(shot, config, context)`.
 * Modifiers run, in definition order, after the shot descriptor is built
 * from the runtime and before the delivery executes. They may only alter the
 * shot descriptor (`shot.*`); they never touch actors directly.
 */

import type { CapabilityConfig, ExplosiveRound, PelletFalloff, Shot } from '@/game/weapons/types'

export interface PelletFalloffConfig extends CapabilityConfig, Partial<PelletFalloff> {}

export interface PierceConfig extends CapabilityConfig {
  count?: number
}

export interface ExplosiveRoundConfig extends CapabilityConfig, Partial<ExplosiveRound> {
  melee?: boolean
}

/** Weapons with several pellets lose damage with distance. */
export const pelletFalloffModifier = Object.freeze({
  apply(shot: Pick<Shot, 'falloff'>, config: PelletFalloffConfig = {}) {
    shot.falloff = { maxDistance: config.maxDistance ?? 26, minFactor: config.minFactor ?? 0.35 }
  },
})

/** Adds extra pierced targets to a hitscan shot (`shot.pierce += count`). */
export const pierceModifier = Object.freeze({
  apply(shot: Pick<Shot, 'pierce'>, config: PierceConfig = {}) {
    shot.pierce += config.count ?? 1
  },
})

/** Every bullet that hits the world explodes. */
export const explosiveRoundModifier = Object.freeze({
  apply(shot: Pick<Shot, 'explosiveRound'>, config: ExplosiveRoundConfig = {}) {
    if (config.melee) return

    shot.explosiveRound = { radius: config.radius ?? 2.4, damageFactor: config.damageFactor ?? 0.45 }
  },
})

/** Built-in modifier capabilities, keyed by capability id. */
export const BUILTIN_MODIFIERS = Object.freeze({ 'pellet-falloff': pelletFalloffModifier, pierce: pierceModifier, 'explosive-round': explosiveRoundModifier })
