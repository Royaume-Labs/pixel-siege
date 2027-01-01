import { crateContents, crateValue, openCrate } from "@/game/data/crates"
import { ARMS } from "@/data/shop/arms"
import { skinOf } from "@/data/shop/skin-offers"
import type { Arm, CrateDrop, SkinDefinition } from "@/types/shop"

/*
 * What a crate holds and what an opening gives is the game's, drawn by the
 * server with its own draw: the browser lists what a crate can hold and
 * shows the items of the server.
 */
export { crateContents, crateValue, openCrate }

/** The arm of a weapon the game sells; refused on a name no arm answers to. */
const armOf = (id: string): Arm => {
  const arm = ARMS.find((entry) => entry.id === id)
  if (!arm) throw new RangeError(`No arm of the kingdom is called "${id}"`)
  return arm
}

/** The skin a drop names, where it is sold: under its weapon, or under the first one for a universal skin. */
export const skinOfDrop = (drop: CrateDrop): { arm: Arm; skin: SkinDefinition } => {
  const arm = drop.weapon ? armOf(drop.weapon) : armOf(ARMS[0].id)
  const skin = skinOf(arm.model, drop.id)
  if (!skin) throw new RangeError(`The skin "${drop.id}" is sold for no arm called "${arm.model}"`)
  return { arm, skin }
}
