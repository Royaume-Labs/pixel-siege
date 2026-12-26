import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export type MachineKind = 'weapon' | 'ammo' | 'shield' | 'upgrade' | 'supply'

export type SupplyKind = 'grenade' | 'medkit'

export interface MachineDefinition {
  /** Model in `public/assets/models/loot/`. */
  model: string
}

export const MACHINES: Readonly<Record<MachineKind, MachineDefinition>> =
  deepFreeze({
    // Weapons and upgrades are paid (`pricing.ts`); the two others are free.
    weapon: { model: 'machine-weapon' },
    ammo: { model: 'machine-ammo' },
    shield: { model: 'machine-shield' },
    upgrade: { model: 'machine-upgrade' },
    // Grenades and medkits, the only machine of the kingdom.
    supply: { model: 'machine-ammo' },
  })

/** What the machine of the kingdom sells, dear: a run lasts 500 waves. */
export const SUPPLIES: Readonly<
  Record<SupplyKind, { name: string; price: number; carried: number }>
> = deepFreeze({
  grenade: { name: 'GRENADE', price: 300, carried: 3 },
  medkit: { name: 'KIT DE SOIN', price: 500, carried: 2 },
})

/** Share of the maximum health a medkit gives back. */
export const MEDKIT_HEAL = 0.6

/** Where the machines of the kingdom stand: by the arrival, then by quarter. */
export const SUPPLY_SITES: readonly (readonly [x: number, z: number])[] =
  deepFreeze([
    [8, 52],
    [0, -400],
    [-200, 0],
    [200, 20],
    [-420, 340],
    [430, 225],
    [20, 440],
    [-430, -435],
    [445, 630],
  ])

export const VENDING = deepFreeze({
  /** Fictive ROY a kill is worth while the casino API is not set up. */
  royPerKill: 10,
  /** Side of the squares of the map that each get one machine. */
  square: 320,
  /** Distance from the spawn of the three first machines. */
  spawnRing: 14,
  reach: 2.6,
  radius: 0.9,
  attempts: 40,
  /** Shield points and share of reserve ammunition sold. */
  shield: 50,
  ammoRatio: 0.5,
})

/**
 * Orders at the weapon machine, delivered by drone before each mega boss: open
 * during the wave that precedes it and the break after that wave.
 */
export const ORDERS = deepFreeze({
  /** Waves from one mega boss to the next. */
  every: 10,
  weapons: 2,
  /** Offers one player may buy among the three. */
  limit: 2,
  /** Upgrades one player may buy before each boss. */
  upgrades: 2,
  /** Seconds from the order to the drop, then of the fall. */
  flightSeconds: 4,
  fallSeconds: 3,
  height: 18,
  speed: 30,
  /** Metres from the buyer to the crate. */
  dropDistance: 7,
  reach: 2.6,
})
