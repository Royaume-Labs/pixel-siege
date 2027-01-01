/* The chest each place of Operation Royaume holds: the look of the owner's models follows the place. */
import type { ChestStyle } from "@/game/data/loot-models"
import { zoneAt } from "@/game/world/royaume/zones"

/** By the name of the place as the minimap shows it, the French the game keeps for its players; the rest of the map has the common chest. The crates the shop sells are never met here. */
const PLACE_CHESTS: Readonly<Record<string, ChestStyle>> = Object.freeze({
  "Zone d'arrivée": "supply",
  "Pont et porte": "military",
  "Marché royal": "supply",
  "Usine d'armement": "zombie",
  "Gare de l'usine": "supply",
  "Zone militaire": "military",
  "Château royal": "military",
  "Cimetière royal": "zombie",
})

export const chestStyleAt = (x: number, z: number): ChestStyle => PLACE_CHESTS[zoneAt(x, z).name] ?? "ordinary"
