import { hashSeed } from '../../core/rng.js'

/**
 * Whether the thing called `key` is one of the `percent` that have a light on:
 * 0 when it is dark, else a number in (0, 1] that tells its windows apart. No
 * random stream is drawn, so a seed keeps its map.
 */
export function litSeed(key: string, percent: number): number {
  const hash = hashSeed(`${key}:lit`)
  return hash % 100 < percent ? ((hash % 997) + 1) / 997 : 0
}

/** Share of the intact buildings that are still occupied. */
export const OCCUPIED_PERCENT = 45
/** Share of the panes that are on in an occupied enterable building. */
export const PANE_PERCENT = 60
/** Share of the parked vehicles with their lights left on. */
export const VEHICLE_PERCENT = 15

/** Hours the first and the last light switch on at dusk, then off at dawn. */
export const DUSK = { from: 17.5, spread: 3 }
export const DAWN = { from: 5, spread: 2 }

/** Where in both spreads the light called `key` switches: [0, 1). */
export function switchPhase(key: string): number {
  return (hashSeed(`${key}:switch`) % 1000) / 1000
}

export function isSwitchedOn(hour: number, phase: number): boolean {
  return (
    hour >= DUSK.from + DUSK.spread * phase ||
    hour < DAWN.from + DAWN.spread * phase
  )
}
/** Lit panes of enterable buildings switch in this many groups. */
export const PANE_GROUPS = 4
