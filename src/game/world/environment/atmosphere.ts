import { hashSeed } from '../../core/rng.ts'
import { WEATHER_LEVELS, type WeatherLevel } from '../../data/materials.ts'

/*
 * Time of day, weather, wind and temperature of a map: a pure function of the
 * seed, the biome and the run time, so two players on one seed see one sky.
 */

export type Weather = 'clear' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'dust'

export const DAY_SECONDS = 600
export const WEATHER_SECONDS = 90
const BLEND_SECONDS = 15
const START_HOUR = 9
/** Chance of a lightning strike in each `FLASH_SECONDS` of a storm. */
const FLASH_CHANCE = 0.08
const FLASH_SECONDS = 0.6

interface Sky {
  cloud: number
  /** Strength of the rain, snow or dust falling. */
  fall: number
  wind: number
  fog: number
  /** Degrees added to the biome temperature. */
  chill: number
}

export const SKIES: Readonly<Record<Weather, Sky>> = {
  clear: { cloud: 0.2, fall: 0, wind: 0.2, fog: 0.0035, chill: 0 },
  cloudy: { cloud: 0.7, fall: 0, wind: 0.4, fog: 0.0045, chill: -2 },
  rain: { cloud: 0.9, fall: 1, wind: 0.6, fog: 0.007, chill: -6 },
  storm: { cloud: 1, fall: 1, wind: 1, fog: 0.009, chill: -8 },
  snow: { cloud: 0.85, fall: 1, wind: 0.4, fog: 0.008, chill: -4 },
  dust: { cloud: 0.4, fall: 1, wind: 0.9, fog: 0.012, chill: 3 },
}

/** Weathers of a biome (repeats weigh more) and its mean temperature. */
const CLIMATES: Readonly<
  Record<string, { weathers: readonly Weather[]; temperature: number }>
> = {
  city: {
    weathers: ['clear', 'clear', 'cloudy', 'rain', 'storm'],
    temperature: 17,
  },
  forest: {
    weathers: ['clear', 'cloudy', 'cloudy', 'rain', 'storm'],
    temperature: 15,
  },
  plain: {
    weathers: ['clear', 'clear', 'clear', 'cloudy', 'rain'],
    temperature: 20,
  },
  desert: { weathers: ['clear', 'clear', 'clear', 'dust'], temperature: 34 },
  coast: {
    weathers: ['clear', 'clear', 'cloudy', 'rain', 'storm'],
    temperature: 24,
  },
  island: {
    weathers: ['clear', 'clear', 'cloudy', 'rain', 'storm'],
    temperature: 28,
  },
  snow: { weathers: ['clear', 'cloudy', 'snow', 'snow'], temperature: -8 },
}

export interface Atmosphere {
  /** 0 to 24. */
  hour: number
  /** Height of the sun: 1 at noon, negative at night. */
  sun: number
  weather: Weather
  cloud: number
  fall: number
  wind: number
  fog: number
  /** Intensity of what falls, or null when nothing does. */
  level: WeatherLevel | null
  temperature: number
  /** Lightning brightness, 0 to 1. */
  flash: number
}

export interface Forced {
  hour?: number
  weather?: Weather
}

export function atmosphereAt(
  seed: string,
  biome: string,
  time: number,
  forced: Forced = {},
): Atmosphere {
  const climate = CLIMATES[biome] ?? CLIMATES.city
  const slot = Math.floor(time / WEATHER_SECONDS)
  const of = (index: number) =>
    forced.weather ??
    climate.weathers[
      hashSeed(`${seed}:weather:${index}`) % climate.weathers.length
    ]
  // Hashed apart, so that the weathers of a seed stay what they were.
  const levelOf = (name: Weather, index: number): WeatherLevel | null => {
    if (SKIES[name].fall === 0) return null
    if (name === 'storm') return 'storm'
    return hashSeed(`${seed}:level:${index}`) % 2 ? 'heavy' : 'light'
  }
  const skyOf = (index: number): Sky => {
    const name = of(index)
    const level = levelOf(name, index)
    const sky = SKIES[name]
    if (!level) return sky
    const scale = WEATHER_LEVELS[level]
    return { ...sky, fall: sky.fall * scale.fall, fog: sky.fog * scale.fog }
  }
  const weather = of(slot)
  const before = skyOf(Math.max(0, slot - 1))
  const after = skyOf(slot)
  const blend = Math.min(1, (time - slot * WEATHER_SECONDS) / BLEND_SECONDS)
  const mix = (key: keyof Sky) =>
    before[key] + (after[key] - before[key]) * blend

  const hour = forced.hour ?? (START_HOUR + (time / DAY_SECONDS) * 24) % 24
  const sun = Math.sin(((hour - 6) / 24) * Math.PI * 2)
  const strike = Math.floor(time / FLASH_SECONDS)
  const struck =
    weather === 'storm' &&
    hashSeed(`${seed}:flash:${strike}`) % 1000 < FLASH_CHANCE * 1000
  return {
    hour,
    sun,
    weather,
    cloud: mix('cloud'),
    fall: mix('fall'),
    wind: mix('wind'),
    fog: mix('fog'),
    level: levelOf(weather, slot),
    temperature: climate.temperature + sun * 7 + mix('chill'),
    flash: struck ? 1 - (time / FLASH_SECONDS - strike) : 0,
  }
}
