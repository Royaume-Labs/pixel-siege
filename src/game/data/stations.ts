/*
 * The stations of the kingdom. They only stand during the break after a
 * wave, around each player, and sell for ROY; the beacon calls the next wave.
 */
import { deepFreeze } from "@/shared/utils/deep-freeze"

export type StationKind = "supply" | "workbench" | "armory" | "beacon"

export type SupplyKind = "ammo" | "medkit" | "grenade"

export type TuneStat = "damage" | "accuracy" | "magazine" | "rate" | "reload" | "crit" | "pierce"

/** Footprint in metres of each model, front towards -Z. */
export const STATIONS: Readonly<
  Record<
    StationKind,
    {
      width: number
      depth: number
      height: number
      /** Degrees from where the player looks, positive to their left, and metres from them: the three stalls in a triangle, the beacon within. */
      angle: number
      reach: number
    }
  >
> = deepFreeze({
  supply: { width: 3.43, depth: 1.54, height: 3.25, angle: 0, reach: 10 },
  workbench: { width: 4.31, depth: 1.25, height: 3.58, angle: 62, reach: 8 },
  armory: { width: 3.92, depth: 1.17, height: 3.58, angle: -62, reach: 8 },
  beacon: { width: 1.96, depth: 1.96, height: 3.38, angle: 0, reach: 4.5 },
})

/** Model units to metres. */
export const STATION_SCALE = 16 / 18

export const STATION = deepFreeze({
  /** Metres from the player to a station when its place is taken, the first tried first. */
  distances: [8, 11, 6, 14],
  /** Metres of clear ground kept between two stations. */
  gap: 2,
  /** Metres from the middle of a station at which it can be used. */
  reach: 3,
  /** Weapons on sale at once. */
  offers: 3,
})

export const SUPPLIES: Readonly<
  Record<
    SupplyKind,
    {
      name: string
      price: number
      carried?: number
    }
  >
> = deepFreeze({
  // Cheap next to a wave's pay (100 ROY and the loot at the first wave): supplies are for the run, not for later.
  ammo: { name: "MUNITIONS", price: 40 },
  medkit: { name: "SOINS", price: 80, carried: 2 },
  grenade: { name: "GRENADES", price: 30, carried: 4 },
})

/** Share of the maximum health a medkit gives back. */
export const MEDKIT_HEAL = 0.5

/**
 * Levels a weapon can gain on each of its characteristics: four tiers, and
 * a rarity opens one. A common weapon improves once, the next rarity twice,
 * and so on: going further means forging the weapon first.
 */
export const TUNE_LEVELS = 4

export const tuneCap = (rarityIdx: number) => Math.min(TUNE_LEVELS, Math.max(1, rarityIdx + 1))

/** What each level of the workbench adds, as a share of the base value. */
export const TUNES: Readonly<
  Record<
    TuneStat,
    {
      name: string
      step: number
      price: number
    }
  >
> = deepFreeze({
  damage: { name: "DÉGÂTS", step: 0.12, price: 2500 },
  accuracy: { name: "PRÉCISION", step: 0.08, price: 2000 },
  magazine: { name: "CHARGEUR", step: 0.17, price: 3000 },
  rate: { name: "CADENCE DE TIR", step: 0.07, price: 2500 },
  reload: { name: "RECHARGEMENT", step: 0.08, price: 2000 },
  // Blades alone: without a level, a blow is never critical.
  crit: { name: "COUPS CRITIQUES", step: 0.1, price: 2500 },
  // Firearms alone: the step is the chance a level adds that a bullet goes on through a zombie.
  pierce: { name: "PERÇANT", step: 0.25, price: 2500 },
})

export type Tunes = Partial<Record<TuneStat, number>>

/** Chance of a critical blow, by the level bought: a quarter of the levels, so 40% at most. An attachment that takes a level off never takes it under none. */
export const critChance = (tunes: Tunes | undefined) => Math.max(0, Math.min(0.4, (tunes?.crit ?? 0) * TUNES.crit.step))

/** Chance that a bullet goes on through a zombie, by the level bought: a quarter a level, so certain at the fourth. */
export const pierceChance = (tunes: Tunes | undefined) => Math.max(0, Math.min(1, (tunes?.pierce ?? 0) * TUNES.pierce.step))

/** What a critical blow deals, as a multiple of a plain one. */
export const CRITICAL_MULTIPLIER = 2

/** What the workbench needs to know of a weapon to know what it may improve. */
export type Tuneable = {
  stats: {
    melee?: unknown
    thrown?: unknown
    mag?: number
    spread?: number
  }
  delivery: { type: string }
}

/**
 * The characteristics a kind of weapon has: a blade has no magazine to fill
 * nor to reload, a thrown weapon has no cadence to raise, only a firearm
 * that scatters has a precision to improve, and only a firearm has bullets
 * to send through a zombie.
 */
export const tunesOf = (weapon: { definition: Tuneable }): TuneStat[] => {
  const { stats, delivery } = weapon.definition

  if (stats.melee) return ["damage", "crit", "rate"]
  if (stats.thrown) return ["damage"]

  const tunes: TuneStat[] = ["damage", "rate"]
  const fed = stats.mag !== undefined && Number.isFinite(stats.mag)

  if (fed) tunes.push("magazine", "reload")
  if (delivery.type === "hitscan" && (stats.spread ?? 0) > 0) tunes.push("accuracy")
  if (delivery.type === "hitscan") tunes.push("pierce")

  return tunes
}

/** Factor of a characteristic: above 1 when more is better, else under it. */
export const tuneFactor = (tunes: Tunes | undefined, stat: TuneStat) => {
  const gain = (tunes?.[stat] ?? 0) * TUNES[stat].step
  return stat === "damage" || stat === "magazine" ? 1 + gain : 1 - gain
}
