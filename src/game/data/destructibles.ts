import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export interface DestructibleDefinition {
  /** Damage it takes to break; one shot deals one. */
  durability: number
  /** Share of each hit ignored, in `[0, 1)`. */
  resistance?: number
  /** Ascending damage shares, in `(0, 1)`, that each start a damage state. */
  states?: readonly number[]
  /** Falls over when felled instead of being crushed where it stands. */
  topples?: boolean
}

/**
 * What breaks. A structure or prop without an entry stands whatever hits it.
 * A shot on the glass of a light puts it out without harming what carries it.
 */
export const DESTRUCTIBLES: Readonly<Record<string, DestructibleDefinition>> =
  deepFreeze({
    lamp: { durability: 3, topples: true },
    bin: { durability: 1 },
    mailbox: { durability: 2 },
    bench: { durability: 2 },
    crate: { durability: 3 },
    'bus-shelter': { durability: 4 },
    'park-lamp': { durability: 3, topples: true },
    'traffic-light': { durability: 3, topples: true },
    floodlight: { durability: 6, topples: true },
    atm: { durability: 4 },
    'neon-sign': { durability: 2 },
    'burning-barrel': { durability: 2 },
    campfire: { durability: 2 },
  })
