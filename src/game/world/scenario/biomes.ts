/*
 * The one kind of world of the game: a town in open country. Its colours and
 * vegetation.
 */

export interface Biome {
  id: string
  /** Shown to the player. */
  name: string
  ground: readonly string[]
  road: string
  sky: number
  tree: 'tree' | 'palm'
  /** Chance of a tree on a free cell of a wood, and share of the map wooded. */
  forest: number
  wooded: number
}

export const BIOMES: readonly Biome[] = [
  {
    id: 'city',
    name: 'Ville',
    ground: ['#5f7a45', '#566f3e', '#69844d'],
    road: '#2b2d31',
    sky: 0x9db4c6,
    tree: 'tree',
    forest: 0.35,
    wooded: 0.4,
  },
]
