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

/** Buildings by the kind of chest found in them; homes for the rest. */
const BUILDING_STYLES: Readonly<Record<ChestStyle, readonly string[]>> = {
  home: [],
  farm: ['farmhouse', 'barn', 'church', 'water-tower'],
  military: ['police-station', 'bunker'],
  medical: ['hospital', 'clinic'],
  shop: [
    'supermarket',
    'corner-shop',
    'bakery',
    'cafe',
    'restaurant',
    'bar',
    'cinema',
  ],
  bank: ['bank', 'office-building', 'office-tower', 'library', 'post-office'],
  industrial: [
    'warehouse',
    'hangar',
    'factory',
    'repair-garage',
    'train-station',
  ],
}

export const styleOfBuilding = (id: string): ChestStyle =>
  CHEST_STYLES.find((style) => BUILDING_STYLES[style].includes(id)) ?? 'home'

/** Style of the chest of each camp table; a farm one elsewhere. */
const TABLE_STYLES: Readonly<Record<string, ChestStyle>> = {
  arsenal: 'military',
  medical: 'medical',
}

export const styleOfTable = (table: string): ChestStyle =>
  TABLE_STYLES[table] ?? 'farm'

/** Model of each thing picked up or found; a weapon shows its own. */
export const ITEM_MODELS: Readonly<Record<string, string>> = deepFreeze({
  health: 'item-health',
  apple: 'item-apple',
  ammo: 'item-ammo',
  shield: 'item-shield',
  points: 'item-points',
  maxhp: 'item-maxhp',
})
