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
  /**
   * Escalation of a run: each tier brings its monsters, mixed with those of
   * the tiers before. `heavyShare` caps the heavy ones of a wave.
   */
  tiers: [
    {
      name: 'Les infectés',
      fromWave: 1,
      heavyShare: 0.15,
      kinds: [
        'grunt',
        'runner',
        'crawler',
        'shambler',
        'office-worker',
        'farmer',
      ],
    },
    {
      name: 'Les infectés armés',
      fromWave: 6,
      heavyShare: 0.15,
      kinds: [
        'sprinter',
        'cook',
        'soldier-husk',
        'firefighter',
        'child-clown',
        'scavenger',
        'raider-rifleman',
        'raider-shotgunner',
      ],
    },
    {
      name: 'Les mutants',
      fromWave: 12,
      heavyShare: 0.15,
      kinds: [
        'spitter',
        'spine-thrower',
        'leaper',
        'blade-arm',
        'shell-back',
        'bloated-one',
        'hound',
        'drone',
      ],
    },
    {
      name: 'Les colosses',
      fromWave: 20,
      heavyShare: 0.35,
      kinds: ['brute', 'charger', 'hulk', 'bear', 'reef-brute', 'silverback'],
    },
    {
      name: 'Les démons',
      fromWave: 30,
      heavyShare: 0.15,
      kinds: [
        'burning-one',
        'electric-one',
        'smoke-wraith',
        'shadow',
        'necromancer',
        'radiant-one',
      ],
    },
  ],
  /** Share of the featured kind and of the second; the others split the rest. */
  lineupShares: { featured: 0.4, second: 0.25 },
  /** Kinds in a wave, by tier. */
  lineupSizes: [2, 3, 4, 4, 5],
  /** Seconds between a cleared wave and the next one. */
  breakTime: 35,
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
