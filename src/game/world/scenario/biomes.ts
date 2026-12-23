import { HALF_EXTENT } from './bounds.ts'
import { noise } from './terrain.ts'

/*
 * The kind of world a map is: its colours, its vegetation, how built up it is
 * and whether the sea surrounds it.
 */

export interface Biome {
  id: string
  /** Shown to the player. */
  name: string
  sea: 'none' | 'coast' | 'island'
  ground: readonly string[]
  road: string
  sky: number
  /** Buildings wanted in each district, lowest and highest. */
  buildings: readonly [number, number]
  tree: 'tree' | 'palm'
  /** Chance of a tree on a free cell of a wood, and share of the map wooded. */
  forest: number
  wooded: number
}

export const BIOMES: readonly Biome[] = [
  {
    id: 'city',
    name: 'Ville',
    sea: 'none',
    ground: ['#5d6065', '#54575c', '#676a6f'],
    road: '#26282c',
    sky: 0x9db4c6,
    buildings: [34, 46],
    tree: 'tree',
    forest: 0.15,
    wooded: 0.3,
  },
  {
    id: 'forest',
    name: 'Forêt',
    sea: 'none',
    ground: ['#3f6b32', '#386129', '#4a7839'],
    road: '#4a4238',
    sky: 0xa8d0e6,
    buildings: [10, 18],
    tree: 'tree',
    forest: 0.6,
    wooded: 0.75,
  },
  {
    id: 'plain',
    name: 'Plaine',
    sea: 'none',
    ground: ['#6f9a42', '#668f3b', '#7ba64c'],
    road: '#5a4f3e',
    sky: 0x9fd6f5,
    buildings: [6, 12],
    tree: 'tree',
    forest: 0.25,
    wooded: 0.25,
  },
  {
    id: 'snow',
    name: 'Neige',
    sea: 'none',
    ground: ['#e8eef4', '#dbe4ee', '#f2f6fa'],
    road: '#8b9098',
    sky: 0xc9d6e2,
    buildings: [8, 14],
    tree: 'tree',
    forest: 0.45,
    wooded: 0.5,
  },
  {
    id: 'desert',
    name: 'Désert',
    sea: 'none',
    ground: ['#cda45e', '#c29650', '#d9b36e'],
    road: '#6b5a44',
    sky: 0xf0cf96,
    buildings: [8, 14],
    tree: 'tree',
    forest: 0.04,
    wooded: 0.2,
  },
  {
    id: 'coast',
    name: 'Plage',
    sea: 'coast',
    ground: ['#d8c38a', '#cdb67a', '#e3d09a'],
    road: '#57534b',
    sky: 0x8fd3f4,
    buildings: [14, 24],
    tree: 'palm',
    forest: 0.2,
    wooded: 0.45,
  },
  {
    id: 'island',
    name: 'Île déserte',
    sea: 'island',
    ground: ['#d6c27f', '#7a9a4a', '#cdb870'],
    road: '#6d6048',
    sky: 0x7fd0f0,
    buildings: [8, 16],
    tree: 'palm',
    forest: 0.4,
    wooded: 0.6,
  },
]

export const SEA_LEVEL = 6.5
export const SEA_BED = 3

/**
 * How far out to sea `(x, z)` is, in metres; negative on land. `landSide` is
 * the direction of the rail, kept dry on a coast.
 */
export function offshore(
  biome: Biome,
  seed: string,
  x: number,
  z: number,
  landSide: number,
): number {
  if (biome.sea === 'none') return -HALF_EXTENT
  const wobble = (noise(`${seed}:shore`, x, z, 90) - 0.5) * 60
  if (biome.sea === 'coast') return -z * landSide - HALF_EXTENT * 0.72 + wobble
  return (
    Math.max(
      Math.abs(x) - (HALF_EXTENT - 42),
      Math.abs(z) - (HALF_EXTENT - 112),
    ) + wobble
  )
}
