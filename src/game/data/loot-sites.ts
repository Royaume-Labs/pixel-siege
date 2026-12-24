import { deepFreeze } from '../../shared/utils/deep-freeze.ts'
import { CHEST_TABLE, type ChestRewardType } from './loot.ts'
import type { LOOT_CONTAINERS } from './loot-containers.ts'

/*
 * Survival camps and loot sites. A loot table is a selection of the contents of
 * the ordinary chest, which keep their relative weights: no new reward.
 */

export const LOOT_TABLES: Readonly<Record<string, readonly ChestRewardType[]>> =
  deepFreeze({
    supplies: ['ammo', 'health', 'shield'],
    medical: ['health', 'maxhp'],
    arsenal: ['weapon'],
  })

export interface LootSiteDefinition {
  id: string
  table: keyof typeof LOOT_TABLES
  container: keyof typeof LOOT_CONTAINERS
  /** Environment models and their offset from the chest, in metres. */
  props: readonly (readonly [model: string, x: number, z: number])[]
  /** Draw weight by kind of world; `default` for those not listed. */
  weights: Readonly<Record<string, number>>
}

const CAMPSITE = '31-parks-playgrounds-sports/camp-site-'
const MILITARY = '15-military-props/'

const SITE_LIST: LootSiteDefinition[] = [
  {
    id: 'survival-camp',
    table: 'supplies',
    container: 'chest',
    props: [
      [`${CAMPSITE}tent-large`, -4.5, -3],
      [`${CAMPSITE}tent`, 4, -3.5],
      [`${CAMPSITE}fire-pit`, 0, 3],
      [`${CAMPSITE}bench-log`, 0, 5.2],
      [`${CAMPSITE}table`, 4.5, 2.5],
    ],
    weights: { default: 3, forest: 6, city: 1 },
  },
  {
    id: 'field-hospital',
    table: 'medical',
    container: 'chest',
    props: [
      [`${MILITARY}small-field-tent`, -3.5, -3],
      [`${MILITARY}medical-crate`, 2.2, -1.5],
      [`${MILITARY}medical-chest`, -2.2, 1.5],
      ['13-furniture/camp-cot', 3.5, 2.5],
    ],
    weights: { default: 2, city: 4 },
  },
  {
    id: 'military-cache',
    table: 'arsenal',
    container: 'chest',
    props: [
      [`${MILITARY}small-field-tent`, 3.5, -3.5],
      [`${MILITARY}ammo-crate`, -2, -1],
      [`${MILITARY}supply-crate`, -2.5, 1.5],
      [`${MILITARY}parachute-crate`, 3, 2.5],
    ],
    weights: { default: 1, desert: 3 },
  },
]

export const LOOT_SITES: readonly LootSiteDefinition[] = deepFreeze(SITE_LIST)

/** Camps and sites put on one map. */
export const LOOT_SITE_COUNT = 3

/** What the definitions ask for and the chest table does not have. */
export function lootTableGaps(
  tables: Readonly<Record<string, readonly string[]>> = LOOT_TABLES,
  sites: readonly { id: string; table: string | number }[] = LOOT_SITES,
): string[] {
  const known = new Set<string>(CHEST_TABLE.map(({ type }) => type))
  return [
    ...Object.entries(tables).flatMap(([id, types]) =>
      types
        .filter((type) => !known.has(type))
        .map((type) => `table "${id}": unknown content "${type}"`),
    ),
    ...sites
      .filter(({ table }) => !(table in tables))
      .map(({ id, table }) => `site "${id}": unknown table "${table}"`),
  ]
}
