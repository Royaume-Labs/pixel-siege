import { MADE_SKINS, SKIN_RARITIES, TYPE_FACTORS, UNIVERSAL_SKINS } from "@/data/shop/skins"
import type { Arm, SkinDefinition, SkinKey, SkinRarity } from "@/types/shop"

/** The look every weapon starts with, which every player owns. */
export const COMMON_SKIN = "base"
/** Stands for every weapon, in what is owned and where a skin is put on. */
export const ALL_WEAPONS = "*"
/** A skin for every weapon costs this many times the price for one. */
const UNIVERSAL_FACTOR = 3

const RANK = Object.keys(SKIN_RARITIES) as SkinRarity[]

/** The skins of an arm, commonest first: those made for its model, then the universal ones. */
export const skinsOf = (model: string): readonly SkinDefinition[] =>
  [...(MADE_SKINS[model] ?? []), ...UNIVERSAL_SKINS].sort((one, other) => RANK.indexOf(one.rarity) - RANK.indexOf(other.rarity))

export const skinOf = (model: string, id: string) => skinsOf(model).find((skin) => skin.id === id)

/** The files of a skin under `public/`: its texture, what shines, its icon. */
export const skinFile = (model: string, id: string, kind: "" | "-glow" | "-icon" = "") => `/assets/textures/skins/${model}/${id}${kind}.png`

/** How the ownership of a skin is written down: every weapon, or one. */
export const skinKey = (arm: Arm, skin: SkinDefinition): SkinKey => `${skin.universal ? ALL_WEAPONS : arm.id}:${skin.id}`

const round = (price: number) => Math.round(price / 50) * 50

/** Price in ROY: a universal skin by its rarity alone, the others by the type of their weapon. */
export const skinPrice = (arm: Arm, skin: SkinDefinition) => {
  const { price } = SKIN_RARITIES[skin.rarity]
  return skin.universal ? price * UNIVERSAL_FACTOR : round(price * (TYPE_FACTORS[arm.type] ?? 1))
}
