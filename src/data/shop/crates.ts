import { CRATES as GAME_CRATES } from "@/game/data/crates"
import { CHEST_SHAPE } from "@/game/data/loot-models"
import type { CrateDefinition, CrateId } from "@/types/shop"

/** A crate of the game by its id; refused here, as the catalogue loads, on a name the game dropped: a screen would sell what cannot be bought. */
const crateOf = (id: CrateId): CrateDefinition => {
  const crate = GAME_CRATES.find((entry) => entry.id === id)
  if (!crate) throw new RangeError(`No crate is called "${id}"`)
  return crate
}

/** The three crates of the shop, sold for ROY: one item for sure, a second and a third by luck. The game keeps their price, their bonus and their odds. */
export const CRATES: Readonly<Record<CrateId, CrateDefinition>> = { kingdom: crateOf("kingdom"), noble: crateOf("noble"), royal: crateOf("royal") }

/** The measures of the chest of each crate, in metres as the game's owner modelled it: where its pivot stands over the ground, its halves, its height. */
export const CRATE_SHAPES: Readonly<Record<CrateId, { base: number; halfX: number; halfZ: number; height: number }>> = {
  kingdom: CHEST_SHAPE.kingdom,
  noble: CHEST_SHAPE.noble,
  royal: CHEST_SHAPE.royal,
}
