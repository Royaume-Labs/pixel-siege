import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { COMMON_SKIN, skinKey as keyOf, skinPrice as priceOf, skinsOf as soldOf } from "@/game/data/skins"
import type { Arm, SkinDefinition, SkinKey } from "@/types/shop"

export { ALL_WEAPONS, COMMON_SKIN } from "@/game/data/skins"

/** The weapon of the game that takes a model of weapon: a model names one weapon. */
export const weaponOfModel = (model: string): string => Object.keys(KINGDOM_ARMS).find((weapon) => KINGDOM_ARMS[weapon]?.model === model) ?? ""

/** The skins sold for the model of a weapon, commonest first; the base look is left out, every player owns it. */
export const skinsOf = (model: string): readonly SkinDefinition[] => soldOf(weaponOfModel(model)).filter(({ id }) => id !== COMMON_SKIN)

export const skinOf = (model: string, id: string) => skinsOf(model).find((skin) => skin.id === id)

/** The files of a skin under `public/`: its texture, what shines, its icon; where the game's `skinFile` puts them. */
export const skinFile = (model: string, id: string, kind: "" | "-glow" | "-icon" = "") => `/assets/textures/skins/${model}/${id}${kind}.png`

/** How the ownership of a skin is written down: every weapon, or one. */
export const skinKey = (arm: Arm, skin: SkinDefinition): SkinKey => keyOf(arm.id, skin.id)

/** Price in ROY, as the game sells it; refused on a skin the game does not sell under that arm. */
export const skinPrice = (arm: Arm, skin: SkinDefinition): number => {
  const price = priceOf(arm.id, skin.id)
  if (price === null) throw new RangeError(`The skin "${skin.id}" is not sold for the ${arm.model}`)
  return price
}
