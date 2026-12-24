/*
 * Catalogue of the volumes of liquid, fire and fog placed in a world, and the
 * rules of where and how long. Visual only: nothing here hurts or blocks.
 */
import { deepFreeze } from '../../shared/utils/deep-freeze.ts'
import type { MATERIALS } from './materials.ts'

export interface VolumeDefinition {
  material: keyof typeof MATERIALS
  /** One of the states of the material. */
  state: string
  /** Metres. */
  radius: number
}

export type VolumeId =
  'puddle' | 'lava-flow' | 'lava-crust' | 'fire-patch' | 'fog-bank'

export const VOLUMES: Readonly<Record<VolumeId, VolumeDefinition>> = deepFreeze(
  {
    puddle: { material: 'water', state: 'still', radius: 2.2 },
    'lava-flow': { material: 'lava', state: 'flowing', radius: 3.5 },
    'lava-crust': { material: 'lava', state: 'cooling', radius: 3.5 },
    'fire-patch': { material: 'fire', state: 'burning', radius: 1.2 },
    'fog-bank': { material: 'fog', state: 'drifting', radius: 9 },
  },
)

export const EFFECT_TUNING = deepFreeze({
  /** Puddles, lava and fog stand on a grid around the viewer. */
  puddle: { cell: 16, reach: 3, chance: 0.3, fillSeconds: 45, drySeconds: 90 },
  lava: {
    cell: 120,
    reach: 1,
    chance: 0.25,
    flowSeconds: 50,
    coolSeconds: 30,
  },
  fog: { cell: 48, reach: 2, chance: 0.35, drift: 1.5, from: 0.006 },
  fire: {
    /** Smaller blasts set nothing alight. */
    minBlast: 3,
    life: 18,
    spreadAfter: 4,
    spreadStep: 2.4,
    generations: 4,
    max: 40,
    /** How much faster rain puts a fire out. */
    wetFactor: 4,
  },
  /** Biomes with lava vents, and biomes whose ground burns. */
  lavaBiomes: ['desert', 'island'],
  flammableBiomes: ['forest', 'plain', 'island', 'coast'],
})
