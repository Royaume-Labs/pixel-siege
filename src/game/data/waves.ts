import { deepFreeze } from "@/shared/utils/deep-freeze"

/** Waves of a run. */
export const WAVES = deepFreeze({
  total: 500,
  /** Zombies of a solo wave: the first one, then what each wave adds. */
  countBase: 60,
  countPerWave: 4,
  /** Past `earlyWaves` the waves grow slower. */
  earlyWaves: 10,
  lateCountPerWave: 1,
  maxCount: 400,
  /** Extra size per player past the first. */
  countPerExtraPlayer: 0.5,
  /** Enemies alive at once; the rest of the wave waits. */
  liveCap: 64,
  /** Seconds between a cleared wave and the next one: long enough to walk to the stations and buy. */
  breakTime: 60,
  firstSpawnDelay: 0.5,
  /**
   * Seconds over which a wave comes in, so that it lasts three to four minutes
   * however fast it is killed. A short wave comes in faster: see `spawnEvery`.
   */
  spawnSeconds: 190,
  /** Longest wait between two zombies of a wave: a short one never trickles in over the whole of `spawnSeconds`. */
  spawnEvery: 1.2,
  /** Share of the pace a spawn may come early or late. */
  spawnJitter: 0.4,
  /** Ring around the player enemies appear in. */
  spawnDistance: { min: 15, max: 34 },
  /** Spots tried while looking for one in sight of the player. */
  sightAttempts: 10,
  /** Mods offered between two waves. */
  modChoices: 3,
  /** Seconds the squad has to vote; then the most voted mod wins alone. */
  choiceSeconds: 30,
  /** Zombies the beacon brings down at once with its lightning, the first of the wave. */
  callStrikes: 6,
  /** Seconds from the call of a wave to the lightning that brings them; the others follow as in any wave. */
  callStrikeDelay: 1.2,
})

/** Zombies of a solo wave before the difficulty, as the waves add up; never past `maxCount`. */
export const waveSize = (wave: number, factor: number): number =>
  Math.min(
    WAVES.maxCount,
    Math.round(
      (WAVES.countBase + (Math.min(wave, WAVES.earlyWaves) - 1) * WAVES.countPerWave + Math.max(0, wave - WAVES.earlyWaves) * WAVES.lateCountPerWave) * factor,
    ),
  )

/** Zombies of a solo wave before the difficulty. */
export const zombiesInWave = (wave: number): number => waveSize(wave, 1)
