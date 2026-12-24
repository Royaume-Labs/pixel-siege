import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export interface WaveBand {
  kind: string
  /** First wave the band applies to. */
  fromWave: number
  /** Roll interval `[min, min + width)` of one enemy. */
  min: number
  width: number
  /** Extra width per wave past `fromWave - 1`, capped by `maxWidth`. */
  widthPerWave?: number
  maxWidth?: number
}

/** Legacy `WAVES_TOTAL`, `startWave` and `updateWaves`. */
export const WAVES = deepFreeze({
  total: 500,
  /** Waves 1 to here keep the legacy sizes. */
  legacyTotal: 10,
  countBase: 5,
  countPerWave: 3.3,
  minCount: 3,
  maxCount: 46,
  /** Past `legacyTotal`. */
  lateCountPerWave: 0.5,
  lateMaxCount: 200,
  /** Extra size per player past the first. */
  countPerExtraPlayer: 0.5,
  /** Enemies alive at once; the rest of the wave waits. Not measured yet. */
  liveCap: 48,
  /** No boss archetype exists yet: a boss wave adds brutes. */
  boss: { every: 25, kind: 'brute', count: 6 },
  /** Kind of a roll outside every band. */
  fallbackKind: 'grunt',
  bands: [
    { kind: 'runner', fromWave: 2, min: 0, width: 0.28 },
    { kind: 'spitter', fromWave: 3, min: 0.28, width: 0.14 },
    { kind: 'drone', fromWave: 4, min: 0.42, width: 0.12 },
    {
      kind: 'brute',
      fromWave: 5,
      min: 0.54,
      width: 0,
      widthPerWave: 0.025,
      maxWidth: 0.12,
    },
  ] as WaveBand[],
  /** Enemies queued on top of the rolled ones. */
  extras: [
    { kind: 'brute', fromWave: 5 },
    { kind: 'brute', fromWave: 8 },
  ],
  firstSpawnDelay: 0.5,
  spawnInterval: { min: 0.22, max: 0.5 },
  /** Fixed interval after a heavy enemy. */
  heavySpawnInterval: 0.9,
  minSpeedDivisor: 0.8,
  /** Ring around the player enemies appear in. */
  spawnDistance: { min: 15, max: 34 },
  /** Spots tried while looking for one in sight of the player. */
  sightAttempts: 10,
  /** Mods offered between two waves. */
  modChoices: 3,
})
