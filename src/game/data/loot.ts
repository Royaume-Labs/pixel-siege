import { deepFreeze } from '../../shared/utils/deep-freeze.ts'
import type { ChestStyle } from './loot-models.ts'

export type PickupKind = 'health' | 'apple' | 'ammo' | 'shield'
export type ChestRewardType =
  'weapon' | 'ammo' | 'health' | 'shield' | 'points' | 'maxhp'

/** Enemy drops (legacy `killEnemy`): cumulative chances, scaled by loot. */
export const ENEMY_DROPS: readonly { kind: PickupKind; chance: number }[] =
  deepFreeze([
    { kind: 'ammo', chance: 0.16 },
    { kind: 'apple', chance: 0.12 },
    { kind: 'health', chance: 0.05 },
  ])

/** Drops a heavy enemy always leaves, with their offset on `x`. */
export const HEAVY_DROPS: readonly { kind: PickupKind; offset: number }[] =
  deepFreeze([
    { kind: 'ammo', offset: 0.8 },
    { kind: 'health', offset: -0.8 },
  ])

/** Cumulative upper bound of each chest content (legacy `rollChestContent`). */
export const CHEST_TABLE: readonly { type: ChestRewardType; below: number }[] =
  deepFreeze([
    { type: 'weapon', below: 0.55 },
    { type: 'ammo', below: 0.7 },
    { type: 'health', below: 0.84 },
    { type: 'shield', below: 0.92 },
    { type: 'points', below: 0.97 },
    { type: 'maxhp', below: 1 },
  ])

/** Rarity index reached below each bound (legacy `rarityFromRng`). */
export const CHEST_RARITY_BOUNDS: readonly number[] = deepFreeze([
  0.66, 0.36, 0.16, 0.05,
])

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
    /** Fewest chests of a map without chunks. */
    count: 5,
    /** Side of the squares of the map that are each given their chests. */
    chunk: 160,
    perChunk: 2,
    /** One chest more in each square for every so many players. */
    playersPerExtra: 4,
    easyBonus: 1,
    /** Share of the loot spots of a building that hold a chest. */
    buildingShare: 0.5,
    /** Chests that always hold a weapon. */
    guaranteedWeapons: 2,
    openRadius: 2.9,
    spotRadius: 0.9,
    jitter: 2.5,
    attempts: 12,
    ammoRatio: 0.3,
    health: 35,
    shield: 50,
    points: 250,
    maxHp: 20,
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
  starterWeapon: { id: 'pistol', weight: 0.35 },
  scavengerFactor: 1.5,
  siphonFactor: 1.5,
})

/** Shield timers (legacy `shieldDur`, `shieldCD`) and dash mod. */
export const MOD_TIMERS = deepFreeze({
  shieldDuration: 4.5,
  shieldDurationBonus: 2,
  shieldCooldownBase: 12,
  shieldCooldownPerWave: 0.25,
  shieldCooldownMin: 4.5,
  shieldCooldownFactor: 0.7,
  dashCooldown: 1.4,
})

/** What the chests of a place hold: the weight of each content. */
export const PLACE_LOOT: Readonly<
  Record<ChestStyle, Readonly<Partial<Record<ChestRewardType, number>>>>
> = deepFreeze({
  home: { weapon: 4, ammo: 2, health: 3, points: 1 },
  farm: { weapon: 5, ammo: 3, health: 2 },
  military: { weapon: 6, ammo: 3, shield: 3 },
  medical: { health: 6, maxhp: 1, shield: 2 },
  shop: { weapon: 3, health: 2, points: 3, ammo: 2 },
  bank: { points: 5, weapon: 3, shield: 2 },
  industrial: { weapon: 5, ammo: 3, shield: 2, points: 1 },
})

/** Kinds of weapon a place favours, by the `type` of the weapon table. */
export const PLACE_WEAPONS: Readonly<Record<ChestStyle, readonly string[]>> =
  deepFreeze({
    home: ['PISTOLET', 'CORPS À CORPS', 'REVOLVER'],
    farm: ['FUSIL À POMPE', 'CORPS À CORPS', 'ARME DE JET'],
    military: [
      'FUSIL D’ASSAUT',
      "FUSIL D'ASSAUT",
      'MITRAILLEUSE',
      'MITRAILLEUSE LOURDE',
      'FUSIL DE PRÉCISION',
      'LANCEUR',
    ],
    medical: ['PISTOLET'],
    shop: ['ARME INSOLITE', 'PISTOLET'],
    bank: ['DOUBLE PISTOLETS', 'MITRAILLETTE', 'REVOLVER'],
    industrial: ['ARME DE JET', 'LANCE-FLAMMES', 'CANON À RAIL', 'CANON TESLA'],
  })

/** Times a favoured weapon weighs what another does. */
export const PLACE_FAVOUR = 4
