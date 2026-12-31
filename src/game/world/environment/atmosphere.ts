/* Time of day of the kingdom: a pure function of the time of the run. */

/** Seconds of a whole day and night, and the hour a run starts. */
export const DAY_SECONDS = 600
const NIGHT_START = 23

export interface Atmosphere {
  /** 0 to 24. */
  hour: number
  /** Height of the sun: 1 at noon, negative at night. */
  sun: number
}

/** @param hour Hour to stay at, for development. */
export const atmosphereAt = (time: number, hour?: number): Atmosphere => {
  // The kingdom is reached by night, then the days go by.
  const now = hour ?? (NIGHT_START + (time * 24) / DAY_SECONDS) % 24
  return {
    hour: now,
    sun: Math.sin(((now - 6) / 24) * Math.PI * 2),
  }
}
