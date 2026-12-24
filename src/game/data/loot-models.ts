/*
 * The models of the loot: the styles of container, with the theme each one
 * belongs to, and what lies inside. Built by `tools/loot/build.py`.
 */
import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export type ChestStyle = 'wooden' | 'military' | 'medical'

export const CHEST_STYLES: Readonly<
  Record<ChestStyle, { theme: string; model: string }>
> = deepFreeze({
  wooden: { theme: 'survival', model: 'chest-wooden' },
  military: { theme: 'military', model: 'chest-military' },
  medical: { theme: 'medical', model: 'chest-medical' },
})

/** Style of the chest of each loot table; wooden elsewhere. */
const TABLE_STYLES: Readonly<Record<string, ChestStyle>> = {
  arsenal: 'military',
  medical: 'medical',
}

export function styleOfTable(table?: string): ChestStyle {
  return TABLE_STYLES[table ?? ''] ?? 'wooden'
}

/** Model of each thing picked up or found; a weapon shows its own. */
export const ITEM_MODELS: Readonly<Record<string, string>> = deepFreeze({
  health: 'item-health',
  apple: 'item-apple',
  ammo: 'item-ammo',
  shield: 'item-shield',
  points: 'item-points',
  maxhp: 'item-maxhp',
})
