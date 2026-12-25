import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export type MachineKind = 'weapon' | 'ammo' | 'shield' | 'upgrade'

export interface MachineDefinition {
  /** Model in `public/assets/models/loot/`. */
  model: string
  /** Price at the first wave, and what each later wave adds. */
  price: number
  perWave: number
}

export const MACHINES: Readonly<Record<MachineKind, MachineDefinition>> =
  deepFreeze({
    weapon: { model: 'machine-weapon', price: 300, perWave: 25 },
    ammo: { model: 'machine-ammo', price: 80, perWave: 4 },
    shield: { model: 'machine-shield', price: 150, perWave: 8 },
    // Its price depends on the weapon: see `pricing.ts`.
    upgrade: { model: 'machine-upgrade', price: 0, perWave: 0 },
  })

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
  /** Seconds from the order to the drop, then of the fall. */
  flightSeconds: 4,
  fallSeconds: 3,
  height: 18,
  speed: 30,
  /** Metres from the buyer to the crate. */
  dropDistance: 7,
  reach: 2.6,
})
