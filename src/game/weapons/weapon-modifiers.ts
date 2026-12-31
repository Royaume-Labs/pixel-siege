/** Effects of the mods on the weapons. */

import { tuneFactor, type Tunes } from "@/game/data/stations"

export const MOD_EFFECTS = Object.freeze({
  /** `reloadMul()`: fast reload takes this share off the reload duration. */
  FAST_RELOAD_MULTIPLIER: 0.35,
  /** `fireRateMul()`: rapid fire multiplies the rate by this, once a level. */
  RAPID_FIRE_FACTOR: 1.18,
  /** `dmgMul()`: hawk multiplies the damage by this, once a level. */
  HAWK_DAMAGE_MULTIPLIER: 1.15,
  /** `spreadMul()`: hawk multiplies the spread by this, once a level. */
  HAWK_SPREAD_MULTIPLIER: 0.7,
  /** `bigmag`: the magazine and the reserve gain this share of their size a level. */
  BIG_MAG_MULTIPLIER: 0.4,
  /** Blast radius of an explosive round, and what a level adds. */
  EXPLOSIVE_ROUND_RADIUS: 2.4,
  /** Share of the damage dealt by its blast, and what a level adds. */
  EXPLOSIVE_ROUND_DAMAGE_FACTOR: 0.45,
  /** `giveWeapon()` duplicate refill: 35% of the reserve capacity. */
  DUPLICATE_AMMO_REFILL_FACTOR: 0.35,
  /** `recoilMul()`: steady takes this share off the kick of a weapon, once a level. */
  STEADY_RECOIL: 0.25,
  /** `dmgMul()`, `fireRateMul()`: overdrive multiplies both by this, once a level. */
  OVERDRIVE_FACTOR: 1.1,
})

/**
 * A mod list holds `id` at its first level and `id:2`, `id:3`… beyond: it
 * travels and is saved as plain strings.
 */
export const modEntry = (id: string, level: number) => (level > 1 ? `${id}:${level}` : id)

/** Level of a mod in a list, 0 when it is not there. */
export const modLevel = (mods: readonly string[], id: string): number => {
  if (!Array.isArray(mods)) return 0

  for (const mod of mods) {
    if (mod === id) return 1
    if (mod.startsWith(`${id}:`)) return Number(mod.slice(id.length + 1)) || 1
  }

  return 0
}

export const hasMod = (mods: readonly string[], id: string): boolean => modLevel(mods, id) > 0

/** What a mod gives at `level` from what it gives at the first: a level adds half of it. */
const grown = (level: number, base: number) => (level > 0 ? base * (1 + 0.5 * (level - 1)) : 0)

/** Factor on the reload time. */
export const reloadMultiplier = (mods: readonly string[]): number => {
  return 1 - Math.min(0.85, grown(modLevel(mods, "fastreload"), MOD_EFFECTS.FAST_RELOAD_MULTIPLIER))
}

/** Factor on the time between two shots. */
export const fireRateMultiplier = (mods: readonly string[]): number => {
  return 1 / (Math.pow(MOD_EFFECTS.RAPID_FIRE_FACTOR, modLevel(mods, "rapidfire")) * Math.pow(MOD_EFFECTS.OVERDRIVE_FACTOR, modLevel(mods, "overdrive")))
}

/** Factor on the damage. */
export const damageMultiplier = (mods: readonly string[]): number => {
  return Math.pow(MOD_EFFECTS.HAWK_DAMAGE_MULTIPLIER, modLevel(mods, "hawk")) * Math.pow(MOD_EFFECTS.OVERDRIVE_FACTOR, modLevel(mods, "overdrive"))
}

/** Factor on the spread. */
export const spreadMultiplier = (mods: readonly string[]): number => {
  return Math.pow(MOD_EFFECTS.HAWK_SPREAD_MULTIPLIER, modLevel(mods, "hawk"))
}

/** Factor on the kick of a weapon. */
export const recoilMultiplier = (mods: readonly string[]): number => 1 - Math.min(0.8, grown(modLevel(mods, "steady"), MOD_EFFECTS.STEADY_RECOIL))

/** Magazine and reserve of a weapon, as a multiple of their size. */
export const bigMagMultiplier = (mods: readonly string[]) => 1 + MOD_EFFECTS.BIG_MAG_MULTIPLIER * modLevel(mods, "bigmag")

/** Reserve capacity of a weapon, with the bigmag mod. `Infinity` for melee. */
export const reserveSize = (baseAmmoMax: number, mods: readonly string[]) =>
  baseAmmoMax === Infinity ? Infinity : Math.round(baseAmmoMax * bigMagMultiplier(mods))

/** Blast of an explosive round at its level. */
export const explosiveRound = (mods: readonly string[]) => {
  const level = modLevel(mods, "explosive")

  return {
    radius: grown(level, MOD_EFFECTS.EXPLOSIVE_ROUND_RADIUS),
    damageFactor: Math.min(0.9, grown(level, MOD_EFFECTS.EXPLOSIVE_ROUND_DAMAGE_FACTOR)),
  }
}

/**
 * Magazine of a weapon: a better rarity holds more.
 *
 * @param baseMag `Infinity` for melee weapons.
 */
export const magazineSize = (baseMag: number, rarity: { mul: number }, mods: readonly string[]): number => {
  if (baseMag === Infinity) return Infinity

  return Math.round(baseMag * bigMagMultiplier(mods) * Math.max(1, rarity.mul * 0.5 + 0.5))
}

/**
 * Reserve a weapon comes with.
 *
 * @param baseAmmoMax `Infinity` for melee weapons.
 * @param startAmmo Factor of the difficulty.
 */
export const startingAmmo = (baseAmmoMax: number, startAmmo: number, mods: readonly string[]): number => {
  if (baseAmmoMax === Infinity) return Infinity

  return Math.round(baseAmmoMax * startAmmo * bigMagMultiplier(mods))
}

/** Damage of one hit, with the rarity, the mods, the levels of workbench and what the attachments add. */
export const weaponDamage = (
  runtime: {
    definition: { stats: { damage: number } }
    damageMul: number
    effective: Tunes
  },
  mods: readonly string[],
): number => {
  return runtime.definition.stats.damage * runtime.damageMul * damageMultiplier(mods) * tuneFactor(runtime.effective, "damage")
}

/** Ammunition a duplicate of a carried weapon gives. */
export const duplicateAmmoRefill = (ammoMax: number): number => {
  if (ammoMax === Infinity) return Infinity

  return Math.round(ammoMax * MOD_EFFECTS.DUPLICATE_AMMO_REFILL_FACTOR)
}
