import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export interface MaterialState {
  /** Texture tiles per second the surface slides along `x` and `z`. */
  drift: readonly [number, number]
}

export interface MaterialDefinition {
  /** Texture names under `public/assets/textures/`. */
  textures: readonly string[]
  states: Readonly<Record<string, MaterialState>>
}

const still: MaterialState = { drift: [0, 0] }
const WATER = '12-water-liquids/'
const EFFECTS = '14-emissive-effects/'

/** Liquids, fire, fog and weather, by stable id. */
export const MATERIALS: Readonly<
  Record<
    'water' | 'lava' | 'fire' | 'fog' | 'rain' | 'snow' | 'storm',
    MaterialDefinition
  >
> = deepFreeze({
  water: {
    textures: [`${WATER}seawater`, `${WATER}clear-water`],
    states: { still, flowing: { drift: [0.04, 0.015] } },
  },
  lava: {
    textures: [`${EFFECTS}embers`],
    states: { flowing: { drift: [0.01, 0.004] }, cooling: still },
  },
  fire: {
    textures: [`${EFFECTS}flames`, `${EFFECTS}sparks`],
    states: { burning: { drift: [0, -0.5] } },
  },
  fog: {
    textures: [`${EFFECTS}fog`, `${EFFECTS}smoke`],
    states: { drifting: { drift: [0.02, 0] } },
  },
  rain: {
    textures: [`${WATER}clear-water`],
    states: { falling: { drift: [0, -1] } },
  },
  snow: {
    textures: ['01-terrain/fresh-snow'],
    states: { falling: { drift: [0, -0.2] } },
  },
  storm: {
    textures: [`${WATER}dark-water`, `${EFFECTS}smoke`],
    states: { falling: { drift: [0.4, -1.4] } },
  },
})

export type WeatherLevel = 'light' | 'heavy' | 'storm'

/** What a level does to the precipitation and to the fog of its weather. */
export const WEATHER_LEVELS: Readonly<
  Record<WeatherLevel, { fall: number; fog: number }>
> = deepFreeze({
  light: { fall: 0.45, fog: 0.8 },
  heavy: { fall: 1, fog: 1 },
  storm: { fall: 1.3, fog: 1.25 },
})
