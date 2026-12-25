/* The whole kingdom, built once. */
import { Builder, type Box, type Light } from './builder.ts'
import { city } from './town.ts'
import { plantForest, type Tree } from './trees.ts'

export interface KingdomScene {
  boxes: readonly Box[]
  glows: readonly Light[]
  pools: readonly Light[]
  trees: readonly Tree[]
}

export function planKingdom(): KingdomScene {
  const builder = new Builder()
  const { trees } = city(builder)
  const { boxes, glows, pools } = builder
  return { boxes, glows, pools, trees: plantForest(trees) }
}
