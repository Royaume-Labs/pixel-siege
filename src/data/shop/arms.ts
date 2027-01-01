import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { weaponOf } from "@/game/data/weapons"
import type { Arm } from "@/types/shop"

/**
 * The type of a weapon as the game holds it, on the one apostrophe of the
 * catalogue: the game spells the type of the rifles of its arsenal with the
 * typographic one, that of its base rifle with the plain one.
 */
const typeOf = (id: string): string => (weaponOf(id)?.type ?? "").replaceAll("’", "'")

/** The arms a run can give, by weapon id of the game, with the model they take and the type their skins are priced by. */
export const ARMS: readonly Arm[] = Object.entries(KINGDOM_ARMS).map(([id, { model, name }]) => ({ id, model, name, type: typeOf(id) }))
