import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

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
  /** Monsters a wave can draw from, by the wave they appear at. */
  roster: [
    { kind: 'grunt', fromWave: 1 },
    { kind: 'shambler', fromWave: 1 },
    { kind: 'runner', fromWave: 2 },
    { kind: 'office-worker', fromWave: 2 },
    { kind: 'spitter', fromWave: 3 },
    { kind: 'sprinter', fromWave: 3 },
    { kind: 'drone', fromWave: 4 },
    { kind: 'crawler', fromWave: 4 },
    { kind: 'brute', fromWave: 5 },
    { kind: 'farmer', fromWave: 7 },
    { kind: 'bloated-one', fromWave: 8 },
    { kind: 'cook', fromWave: 10 },
    { kind: 'soldier-husk', fromWave: 11 },
    { kind: 'firefighter', fromWave: 13 },
    { kind: 'child-clown', fromWave: 14 },
  ],
  /** Share of each of the three kinds of a wave, the featured one first. */
  lineupShares: [0.5, 0.25, 0.25],
  /** Most of a wave that may be heavy monsters. */
  maxHeavyShare: 0.15,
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
