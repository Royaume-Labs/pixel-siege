import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export type MachineKind = 'weapon' | 'ammo' | 'shield'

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
  })

export const VENDING = deepFreeze({
  /** Points of score worth one credit. */
  scorePerCredit: 10,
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

/** Price of a purchase from `kind` during `wave`. */
export function machinePrice(kind: MachineKind, wave: number) {
  const { price, perWave } = MACHINES[kind]
  return price + perWave * Math.max(0, wave - 1)
}
