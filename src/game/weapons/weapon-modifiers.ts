/** Effects of the mods on the weapons; their numbers are `MOD_EFFECTS`, in `data/mods.ts`. */

import { LOOT } from "@/game/data/loot"
import { tuneFactor, type Tunes } from "@/game/data/stations"
import { MOD_EFFECTS } from "@/game/data/mods"
import { PLAYER_MOVEMENT } from "@/game/entities/player/player-state"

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

/** What a mod gives at `level` from what it gives at the first: a level adds half of it again. */
const grown = (level: number, base: number) => (level > 0 ? base * (1 + 0.5 * (level - 1)) : 0)

/** A share a level takes off, up to `most` altogether. */
const takenOff = (
  level: number,
  {
    share,
    most,
  }: {
    share: number
    most: number
  },
) => Math.min(most, grown(level, share))

/** Factor on the reload time. */
export const reloadMultiplier = (mods: readonly string[]): number => 1 - takenOff(modLevel(mods, "fastreload"), MOD_EFFECTS.fastreload)

/** Factor on the time between two shots. */
export const fireRateMultiplier = (mods: readonly string[]): number =>
  1 / (Math.pow(MOD_EFFECTS.rapidfire.rate, modLevel(mods, "rapidfire")) * Math.pow(MOD_EFFECTS.overdrive.rate, modLevel(mods, "overdrive")))

/** Factor on the damage. */
export const damageMultiplier = (mods: readonly string[]): number =>
  Math.pow(MOD_EFFECTS.hawk.damage, modLevel(mods, "hawk")) * Math.pow(MOD_EFFECTS.overdrive.damage, modLevel(mods, "overdrive"))

/** Factor on the spread. */
export const spreadMultiplier = (mods: readonly string[]): number => Math.pow(MOD_EFFECTS.hawk.spread, modLevel(mods, "hawk"))

/** Factor on the kick of a weapon. */
export const recoilMultiplier = (mods: readonly string[]): number => 1 - takenOff(modLevel(mods, "steady"), MOD_EFFECTS.steady)

/** Magazine and reserve of a weapon, as a multiple of their size. */
export const bigMagMultiplier = (mods: readonly string[]) => 1 + MOD_EFFECTS.bigmag.share * modLevel(mods, "bigmag")

/** Seconds before the next dash: the one of the body, `base`, as the boost mod shortens it. */
export const dashCooldownOf = (mods: readonly string[], base: number = PLAYER_MOVEMENT.dashCooldown) =>
  Math.max(MOD_EFFECTS.dashplus.least, base / MOD_EFFECTS.dashplus.faster ** modLevel(mods, "dashplus"))

/** Reserve capacity of a weapon, with the bigmag mod. `Infinity` for melee. */
export const reserveSize = (baseAmmoMax: number, mods: readonly string[]) =>
  baseAmmoMax === Infinity ? Infinity : Math.round(baseAmmoMax * bigMagMultiplier(mods))

/** Blast of an explosive round at its level. */
export const explosiveRound = (mods: readonly string[]) => {
  const level = modLevel(mods, "explosive")
  const { radius, damage, most } = MOD_EFFECTS.explosive

  return {
    radius: grown(level, radius),
    damageFactor: Math.min(most, grown(level, damage)),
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

/** Ammunition a duplicate of a carried weapon gives: a share of its reserve, whatever the mods. */
export const duplicateAmmoRefill = (ammoMax: number): number => {
  if (ammoMax === Infinity) return Infinity

  return Math.round(ammoMax * LOOT.duplicateRefill)
}
