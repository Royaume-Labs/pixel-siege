/**
 * Legacy weapon modifier formulas (legacy `hasMod`, `dmgMul`, `spreadMul`,
 * `reloadMul`, `fireRateMul`, `makeWeaponInstance`, `weaponDmg`,
 * `pelletsFalloff`).
 *
 * The values live outside `data/mods.ts` because the legacy mod table carries
 * no numeric configuration; each effect is computed here, in the combat
 * domain, exactly like the legacy helpers. Mods are ordinary identifiers from
 * `data/mods.ts`.
 */

import { tuneFactor, type Tunes } from '../data/stations.ts'

/** Legacy effect constants, traced one by one to the legacy source. */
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
  /** Legacy explosive mod blast radius (`explode(x, y, z, 2.4, …)`). */
  EXPLOSIVE_ROUND_RADIUS: 2.4,
  /** Legacy explosive mod enemy damage factor. */
  EXPLOSIVE_ROUND_DAMAGE_FACTOR: 0.45,
  /** Legacy explosive mod world damage. */
  EXPLOSIVE_ROUND_WORLD_DAMAGE: 3,
  /** `pelletsFalloff()`: distance from which the shotgun loses damage. */
  PELLET_FALLOFF_DISTANCE: 26,
  /** `pelletsFalloff()`: minimum damage factor at long range. */
  PELLET_FALLOFF_FLOOR: 0.35,
  /** `giveWeapon()` duplicate refill: 35% of the reserve capacity. */
  DUPLICATE_AMMO_REFILL_FACTOR: 0.35,
})

function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value
}

/**
 * @param {readonly string[]} mods
 * @param {string} id
 * @returns {boolean}
 */
export function hasMod(mods: readonly string[], id: string): boolean {
  return Array.isArray(mods) && mods.includes(id)
}

/**
 * Legacy `reloadMul()`.
 *
 * @param {readonly string[]} mods
 * @returns {number}
 */
export function reloadMultiplier(mods: readonly string[]): number {
  return hasMod(mods, 'fastreload') ? MOD_EFFECTS.FAST_RELOAD_MULTIPLIER : 1
}

/**
 * Legacy `fireRateMul()`: multiplier applied to the weapon cooldown.
 *
 * @param {readonly string[]} mods
 * @returns {number}
 */
export function fireRateMultiplier(mods: readonly string[]): number {
  return hasMod(mods, 'rapidfire') ? 1 / MOD_EFFECTS.RAPID_FIRE_FACTOR : 1
}

/**
 * Legacy `dmgMul()`.
 *
 * @param {readonly string[]} mods
 * @returns {number}
 */
export function damageMultiplier(mods: readonly string[]): number {
  return hasMod(mods, 'hawk') ? MOD_EFFECTS.HAWK_DAMAGE_MULTIPLIER : 1
}

/**
 * Legacy `spreadMul()`.
 *
 * @param {readonly string[]} mods
 * @returns {number}
 */
export function spreadMultiplier(mods: readonly string[]): number {
  return hasMod(mods, 'hawk') ? MOD_EFFECTS.HAWK_SPREAD_MULTIPLIER : 1
}

/**
 * Legacy `makeWeaponInstance` magazine size:
 * `Math.round(def.mag * (bigmag ? 1.4 : 1) * Math.max(1, rar.mul * 0.5 + 0.5))`.
 *
 * @param {number} baseMag `Infinity` for melee weapons.
 * @param {{ mul: number }} rarity
 * @param {readonly string[]} mods
 * @returns {number}
 */
export function magazineSize(
  baseMag: number,
  rarity: { mul: number },
  mods: readonly string[],
): number {
  if (baseMag === Infinity) return Infinity
  const bigMag = hasMod(mods, 'bigmag') ? MOD_EFFECTS.BIG_MAG_MULTIPLIER : 1
  return Math.round(baseMag * bigMag * Math.max(1, rarity.mul * 0.5 + 0.5))
}

/**
 * Legacy `makeWeaponInstance` starting reserve ammunition:
 * `Math.round(def.ammoMax * G.diff.startAmmo * (bigmag ? 1.4 : 1))`.
 *
 * @param {number} baseAmmoMax `Infinity` for melee weapons.
 * @param {number} startAmmo Difficulty starting ammo multiplier.
 * @param {readonly string[]} mods
 * @returns {number}
 */
export function startingAmmo(
  baseAmmoMax: number,
  startAmmo: number,
  mods: readonly string[],
): number {
  if (baseAmmoMax === Infinity) return Infinity
  const bigMag = hasMod(mods, 'bigmag') ? MOD_EFFECTS.BIG_MAG_MULTIPLIER : 1
  return Math.round(baseAmmoMax * startAmmo * bigMag)
}

/**
 * Legacy `weaponDmg(w)`: `def.dmg * dmgMulV * dmgMul()`.
 *
 * @param {{ definition: { stats: { damage: number } }, damageMul: number }} runtime
 * @param {readonly string[]} mods
 * @returns {number}
 */
export function weaponDamage(
  runtime: {
    definition: { stats: { damage: number } }
    damageMul: number
    tunes?: Tunes
  },
  mods: readonly string[],
): number {
  return (
    runtime.definition.stats.damage *
    runtime.damageMul *
    damageMultiplier(mods) *
    tuneFactor(runtime.tunes, 'damage')
  )
}

/**
 * Legacy `pelletsFalloff(w, dist)`: only multi-pellet weapons lose damage
 * with distance.
 *
 * @param {{ pellets: number }} shot
 * @param {number} distance
 * @returns {number}
 */
export function pelletsFalloff(
  shot: { pellets: number },
  distance: number,
): number {
  if (!shot.pellets || shot.pellets <= 1) return 1
  return clamp(
    1 - distance / MOD_EFFECTS.PELLET_FALLOFF_DISTANCE,
    MOD_EFFECTS.PELLET_FALLOFF_FLOOR,
    1,
  )
}

/**
 * Legacy `giveWeapon` duplicate refill amount: `Math.round(ammoMax * 0.35)`.
 *
 * @param {number} ammoMax
 * @returns {number}
 */
export function duplicateAmmoRefill(ammoMax: number): number {
  if (ammoMax === Infinity) return Infinity
  return Math.round(ammoMax * MOD_EFFECTS.DUPLICATE_AMMO_REFILL_FACTOR)
}
