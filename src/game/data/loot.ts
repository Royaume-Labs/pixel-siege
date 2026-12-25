import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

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
    count: 5,
    easyBonus: 1,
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
