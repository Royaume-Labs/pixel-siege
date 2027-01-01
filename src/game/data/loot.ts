import { deepFreeze } from "@/shared/utils/deep-freeze"
import type { ChestStyle } from "@/game/data/loot-models"

export type PickupKind = "health" | "apple" | "ammo" | "shield"
export type ChestRewardType = "weapon" | "ammo" | "health" | "shield" | "points" | "maxhp" | "grenade" | "medkit"

/** Enemy drops: cumulative chances, scaled by loot. */
export const ENEMY_DROPS: readonly {
  kind: PickupKind
  chance: number
}[] = deepFreeze([
  { kind: "ammo", chance: 0.3 },
  { kind: "apple", chance: 0.12 },
  { kind: "health", chance: 0.05 },
])

/** Drops a heavy enemy always leaves, with their offset on `x`. */
export const HEAVY_DROPS: readonly {
  kind: PickupKind
  offset: number
}[] = deepFreeze([
  { kind: "ammo", offset: 0.8 },
  { kind: "health", offset: -0.8 },
])

/** Rarity index reached below each bound. */
export const CHEST_RARITY_BOUNDS: readonly number[] = deepFreeze([0.66, 0.36, 0.16, 0.05])

export const LOOT = deepFreeze({
  pickup: {
    health: 28,
    apple: 12,
    shield: 25,
    ammoRatio: 0.22,
    ammoMin: 8,
    life: 35,
    max: 60,
    height: 1.2,
    restHeight: 0.45,
    gravity: 16,
    jumpSpeed: { min: 2, max: 4 },
    drift: 1.2,
    magnetRadius: 2.6,
    /** Life under which the magnet pulls (one second after the drop). */
    magnetBelowLife: 34,
    magnetSpeed: 7,
    collectRadius: 1.15,
    collectHeight: 2.2,
    collectAim: 0.9,
  },
  chest: {
    /** Side of the squares of the map that are each given their chests. */
    chunk: 160,
    perChunk: 2,
    /** One chest more in each square for every so many players. */
    playersPerExtra: 4,
    easyBonus: 1,
    /** Chests that always hold a weapon. */
    guaranteedWeapons: 2,
    openRadius: 2.9,
    /** Room kept around a chest: more than the half width of the widest, so that nothing stands over it. */
    spotRadius: 1,
    attempts: 12,
    ammoRatio: 0.3,
    health: 35,
    shield: 50,
    points: 250,
    maxHp: 20,
    /** Grenades and medkits a chest of the army hands over. */
    grenade: 2,
    medkit: 1,
  },
  /** Best weapon tier a chest may hold, from each wave on. */
  tierByWave: [
    { wave: 1, tier: 1 },
    { wave: 4, tier: 2 },
    { wave: 10, tier: 3 },
    { wave: 25, tier: 4 },
  ],
  /** `pickWeaponId`: weight by tier, then adjusted by the wave. */
  tierWeights: [0.9, 1.0, 0.85, 0.5, 0.25],
  starterWeapon: { id: "pistol", weight: 0.35 },
  /** Share of its reserve a duplicate of a carried weapon hands over. */
  duplicateRefill: 0.35,
})

/** Seconds the shield takes to come back once broken: shorter as the waves go by, never under `least`; `MOD_EFFECTS.shieldplus` shortens it. */
export const SHIELD_RECHARGE = deepFreeze({ base: 12, perWave: 0.25, least: 4.5 })

/**
 * What the chest of a place holds: the weight of each content. The chests of
 * the army and of the stations hold supplies alone, never a weapon, and those
 * of the army grenades and medkits besides; the noble and the royal chests pay
 * in points; the zombie chest gambles on a weapon of a lesser rarity.
 */
export const PLACE_LOOT: Readonly<Record<ChestStyle, Readonly<Partial<Record<ChestRewardType, number>>>>> = deepFreeze({
  ordinary: { weapon: 4, ammo: 3, health: 2, shield: 1 },
  military: { ammo: 4, health: 2, shield: 2, grenade: 2, medkit: 1 },
  supply: { ammo: 4, health: 2, shield: 2, maxhp: 1 },
  kingdom: { weapon: 4, ammo: 3, health: 2, points: 1 },
  noble: { weapon: 3, points: 3, shield: 2, maxhp: 1 },
  royal: { weapon: 4, points: 4, shield: 2 },
  zombie: { weapon: 5, ammo: 3, points: 2 },
})

/** Kinds of weapon a chest favours, by the `type` of the weapon table. */
export const PLACE_WEAPONS: Readonly<Record<ChestStyle, readonly string[]>> = deepFreeze({
  ordinary: ["PISTOLET", "CORPS À CORPS", "REVOLVER"],
  military: [],
  supply: [],
  kingdom: ["FUSIL À POMPE", "MITRAILLETTE", "PISTOLET"],
  noble: ["ARBALÈTE", "REVOLVER", "FUSIL DE PRÉCISION"],
  royal: ["FUSIL DE PRÉCISION", "LANCEUR", "LANCE-ROQUETTES", "CANON TESLA", "MITRAILLEUSE"],
  zombie: ["CORPS À CORPS", "MÊLÉE", "FUSIL À POMPE"],
})

/** Times the loot of the difficulty, for the rarity of the weapon of a chest. */
export const PLACE_QUALITY: Readonly<Record<ChestStyle, number>> = deepFreeze({
  ordinary: 1,
  military: 1,
  supply: 1,
  kingdom: 1.1,
  noble: 1.25,
  royal: 1.5,
  zombie: 0.7,
})

/** Times a favoured weapon weighs what another does. */
export const PLACE_FAVOUR = 4
