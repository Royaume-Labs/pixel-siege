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
  /** Enemies alive at once; the rest of the wave waits. Not measured yet. */
  liveCap: 48,
  /** Seconds between a cleared wave and the next one: long enough to walk to the stations and buy. */
  breakTime: 60,
  firstSpawnDelay: 0.5,
  /**
   * Seconds over which a wave comes in, so that it lasts three to four minutes
   * however fast it is killed.
   */
  spawnSeconds: 190,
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
})

/** Zombies of a solo wave before the difficulty, never past `maxCount`. */
export const zombiesInWave = (wave: number): number =>
  Math.min(
    WAVES.maxCount,
    WAVES.countBase + (Math.min(wave, WAVES.earlyWaves) - 1) * WAVES.countPerWave + Math.max(0, wave - WAVES.earlyWaves) * WAVES.lateCountPerWave,
  )
