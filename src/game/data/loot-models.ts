/*
 * The models of the loot: the styles of container, by the place they stand in,
 * and what lies inside. Built by `tools/loot/build.py`.
 */
import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/** Where a chest stands, which gives it its look and what it holds. */
export const CHEST_STYLES = [
  'home',
  'farm',
  'military',
  'medical',
  'shop',
  'bank',
  'industrial',
] as const

export type ChestStyle = (typeof CHEST_STYLES)[number]

/** Looks a place has for its chests. */
export const CHEST_VARIANTS = 6

/** Model of the chest of a place; the id picks one of its looks. */
export const chestModel = (style: ChestStyle, id: number) =>
  `chest-${style}-${(id % CHEST_VARIANTS) + 1}`

/** Model of each thing picked up or found; a weapon shows its own. */
export const ITEM_MODELS: Readonly<Record<string, string>> = deepFreeze({
  health: 'item-health',
  apple: 'item-apple',
  ammo: 'item-ammo',
  shield: 'item-shield',
  points: 'item-points',
  maxhp: 'item-maxhp',
})
