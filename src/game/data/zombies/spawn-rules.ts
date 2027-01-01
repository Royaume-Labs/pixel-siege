import { isKingWave } from "@/game/data/boss"
import { deepFreeze } from "@/shared/utils/deep-freeze"

export const BASE_ZOMBIE = "zombie-standard"

/** Most of its health one weapon hit may take from a zombie. */
export const MAX_HIT_SHARE = 0.6

export const SPAWN_RULES = deepFreeze({
  /** Share of every wave made of variants, among those the wave unlocks; the rest is the base zombie. */
  variantShare: 0.6,
  /** Different variants of a wave, by the first wave of each band. */
  variety: [
    { fromWave: 1, min: 2, max: 3 },
    { fromWave: 51, min: 3, max: 5 },
    { fromWave: 151, min: 4, max: 6 },
    { fromWave: 301, min: 5, max: 7 },
    { fromWave: 401, min: 6, max: 8 },
  ],
  /** Weight kept by a variant of the previous wave, against repetitions. */
  repeatWeight: 0.35,
  /** Waves after its unlock before a heavy variant is drawn at full weight. */
  heavyRampWaves: 50,
  /** Waves between two gilded bodies of the treasury. */
  goldEvery: 10,
})

/** Whether a wave carries a gilded body: one every `goldEvery` waves, and never the king's. */
export const gildedWave = (wave: number): boolean => !isKingWave(wave) && wave % SPAWN_RULES.goldEvery === 0

/** How many gilded bodies a wave holds: what a report of kills in it may claim. */
export const gildedInWave = (wave: number): number => (gildedWave(wave) ? 1 : 0)
