import { SLOT_LEVELS as SLOTS_OF_GAME } from "@/shared/constants/classes"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"

/** The level at which each slot of class opens: the second at 10, the third at 20. The server refuses a slot on it, the casier shows it. */
export const SLOT_LEVELS: readonly number[] = SLOTS_OF_GAME

export interface ClassWeapon {
  id: string
  name: string
  rarity: "common" | "uncommon" | "rare" | "epic" | "legendary"
  tunes: number
}

export interface ClassKit {
  slot: number
  name: string
  main: ClassWeapon
  side: ClassWeapon
}

/** The weapons of a class, as the arms of the kingdom name them. */
const weapon = (id: string, rarity: ClassWeapon["rarity"], tunes: number): ClassWeapon => ({ id, name: KINGDOM_ARMS[id]?.name ?? id, rarity, tunes })

/** Three classes as the interface shows them: an example for the casier, the server holding the classes of each player. */
export const CLASSES: readonly ClassKit[] = [
  { slot: 1, name: "Assaut", main: weapon("rifle", "rare", 5), side: weapon("pistol", "common", 1) },
  { slot: 2, name: "Poings", main: weapon("smg", "uncommon", 3), side: weapon("compact-pistol", "common", 0) },
  { slot: 3, name: "Prairie", main: weapon("shotgun", "common", 1), side: weapon("machette", "common", 0) },
]
