import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/** What a blast hits. */
export type CraterSurface = 'soil' | 'sand' | 'snow' | 'asphalt' | 'concrete'

interface CraterLook {
  /** Ground laid bare in the middle of the blast. */
  floor: string
  /** Decal of the marks left around it. */
  marks: string
  /** Texture of the pieces thrown around. */
  rubble: string
}

const DECALS = '13-wear-damage-decals/'

export const CRATER_LOOKS: Record<CraterSurface, CraterLook> = deepFreeze({
  soil: {
    floor: '01-terrain/cracked-soil',
    marks: `${DECALS}explosion-marks`,
    rubble: '01-terrain/natural-soil',
  },
  sand: {
    floor: '01-terrain/wet-sand',
    marks: `${DECALS}burn-marks`,
    rubble: '01-terrain/dark-sand',
  },
  snow: {
    floor: '01-terrain/dirty-snow',
    marks: `${DECALS}soot`,
    rubble: '01-terrain/snow-covered-ground',
  },
  asphalt: {
    floor: '05-roads-urban/cracked-asphalt',
    marks: `${DECALS}deep-cracks`,
    rubble: '05-roads-urban/bitumen',
  },
  concrete: {
    floor: '02-concrete-masonry/destroyed-concrete',
    marks: `${DECALS}concrete-chips`,
    rubble: '02-concrete-masonry/cracked-concrete',
  },
})

export const CRATER_TUNING = deepFreeze({
  /** Latest blasts whose marks stay. */
  kept: 40,
  rubblePerBlast: 14,
})

/** Surface of the open ground of each biome; soil elsewhere. */
export const BIOME_GROUND: Readonly<Record<string, CraterSurface>> = {
  city: 'concrete',
  desert: 'sand',
  coast: 'sand',
  island: 'sand',
  snow: 'snow',
}

/** Surface of the roads of each biome; packed soil elsewhere. */
export const BIOME_ROAD: Readonly<Record<string, CraterSurface>> = {
  city: 'asphalt',
  coast: 'asphalt',
  snow: 'snow',
}
