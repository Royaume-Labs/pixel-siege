/* The whole kingdom, built once. */
import { Builder, type Box, type Light, type Prop } from './builder.ts'
import { city } from './town.ts'
import { plantForest, type Tree } from './trees.ts'

export interface KingdomScene {
  boxes: readonly Box[]
  glows: readonly Light[]
  pools: readonly Light[]
  trees: readonly Tree[]
  props: readonly Prop[]
}

export function planKingdom(): KingdomScene {
  const builder = new Builder()
  const { trees } = city(builder)
  const { boxes, glows, pools, props } = builder
  return { boxes, glows, pools, props, trees: plantForest(trees) }
}
