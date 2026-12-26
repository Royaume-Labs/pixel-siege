/* What the menu shows of the game data. */
import { DIFFICULTIES } from '../game/data/difficulties.ts'
import { WEAPONS } from '../game/data/weapons.ts'

// The map of the kingdom is always the same one.
export const MAP_SEED = 'ROYAUME-001'

export const MENU_DIFFICULTIES = Object.values(DIFFICULTIES).map((difficulty) => ({
  id: difficulty.id,
  label: difficulty.label,
  weapons: difficulty.start.map((id) => WEAPONS.find((weapon) => weapon.id === id)!.name),
  count: difficulty.count,
  health: difficulty.hp,
  damage: difficulty.dmg,
  loot: difficulty.loot,
  score: difficulty.scoreMul,
}))
