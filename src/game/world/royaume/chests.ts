/* The chest each quarter of the kingdom holds: the look of the owner's models follows the place. */
import type { ChestStyle } from '@/game/data/loot-models'
import { zoneAt } from '@/game/world/royaume/zones'

/** By the name of the quarter as the minimap shows it, the French the game keeps for its players; the rest of the town has the common chest. */
const QUARTER_CHESTS: Readonly<Record<string, ChestStyle>> = Object.freeze({
  'Place du Lion': 'kingdom',
  'Marché royal': 'kingdom',
  'Château royal': 'royal',
  'Arène des tournois': 'royal',
  Cathédrale: 'noble',
  Cimetière: 'zombie',
  'Usine des Forges': 'zombie',
  'Zone militaire A-3': 'military',
  'Gare Royale': 'supply',
  "Base d'extraction": 'supply',
})

export function chestStyleAt(x: number, z: number): ChestStyle {
  const held: ChestStyle | undefined = QUARTER_CHESTS[zoneAt(x, z).name]
  return held ?? 'ordinary'
}
