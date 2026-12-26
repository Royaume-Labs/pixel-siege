/** Effects of the mods on the weapons. */

import { tuneFactor, type Tunes } from '../data/stations.ts'

export const MOD_EFFECTS = Object.freeze({
  /** `reloadMul()`: fast reload divides the reload duration by this factor. */
  FAST_RELOAD_MULTIPLIER: 0.65,
  /** `fireRateMul()`: rapid fire multiplies the cooldown by `1 / 1.18`. */
  RAPID_FIRE_FACTOR: 1.18,
  /** `dmgMul()`: hawk adds 15% damage. */
  HAWK_DAMAGE_MULTIPLIER: 1.15,
  /** `spreadMul()`: hawk multiplies spread by 0.7. */
  HAWK_SPREAD_MULTIPLIER: 0.7,
  /** `bigmag`: +40% magazine size and starting ammo. */
  BIG_MAG_MULTIPLIER: 1.4,
  /** Blast radius of an explosive round. */
  EXPLOSIVE_ROUND_RADIUS: 2.4,
  /** Share of the damage dealt by its blast. */
  EXPLOSIVE_ROUND_DAMAGE_FACTOR: 0.45,
  /** `giveWeapon()` duplicate refill: 35% of the reserve capacity. */
  DUPLICATE_AMMO_REFILL_FACTOR: 0.35,
})

/**
 */
export function hasMod(mods: readonly string[], id: string): boolean {
  return Array.isArray(mods) && mods.includes(id)
}

/** Factor on the reload time. */
export function reloadMultiplier(mods: readonly string[]): number {
  return hasMod(mods, 'fastreload') ? MOD_EFFECTS.FAST_RELOAD_MULTIPLIER : 1
}

/** Factor on the time between two shots. */
export function fireRateMultiplier(mods: readonly string[]): number {
  return hasMod(mods, 'rapidfire') ? 1 / MOD_EFFECTS.RAPID_FIRE_FACTOR : 1
}

/** Factor on the damage. */
export function damageMultiplier(mods: readonly string[]): number {
  return hasMod(mods, 'hawk') ? MOD_EFFECTS.HAWK_DAMAGE_MULTIPLIER : 1
}

/** Factor on the spread. */
export function spreadMultiplier(mods: readonly string[]): number {
  return hasMod(mods, 'hawk') ? MOD_EFFECTS.HAWK_SPREAD_MULTIPLIER : 1
}

/**
 * Magazine of a weapon: a better rarity holds more.
 *
 * @param baseMag `Infinity` for melee weapons.
 */
export function magazineSize(baseMag: number, rarity: { mul: number }, mods: readonly string[]): number {
  if (baseMag === Infinity) return Infinity

  const bigMag = hasMod(mods, 'bigmag') ? MOD_EFFECTS.BIG_MAG_MULTIPLIER : 1
  return Math.round(baseMag * bigMag * Math.max(1, rarity.mul * 0.5 + 0.5))
}

/**
 * Reserve a weapon comes with.
 *
 * @param baseAmmoMax `Infinity` for melee weapons.
 * @param startAmmo Factor of the difficulty.
 */
export function startingAmmo(baseAmmoMax: number, startAmmo: number, mods: readonly string[]): number {
  if (baseAmmoMax === Infinity) return Infinity

  const bigMag = hasMod(mods, 'bigmag') ? MOD_EFFECTS.BIG_MAG_MULTIPLIER : 1
  return Math.round(baseAmmoMax * startAmmo * bigMag)
}

/** Damage of one hit, with the rarity, the mods and the tunes. */
export function weaponDamage(
  runtime: {
    definition: { stats: { damage: number } }
    damageMul: number
    tunes?: Tunes
  },
  mods: readonly string[],
): number {
  return runtime.definition.stats.damage * runtime.damageMul * damageMultiplier(mods) * tuneFactor(runtime.tunes, 'damage')
}

/** Ammunition a duplicate of a carried weapon gives. */
export function duplicateAmmoRefill(ammoMax: number): number {
  if (ammoMax === Infinity) return Infinity

  return Math.round(ammoMax * MOD_EFFECTS.DUPLICATE_AMMO_REFILL_FACTOR)
}
