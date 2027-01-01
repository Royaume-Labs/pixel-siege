import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { SKIN_RARITIES as RARITIES_OF_GAME, COMMON_SKIN, skinsOf, type SkinRarity } from "@/game/data/skins"
import type { SkinDefinition } from "@/types/shop"

/** Price of a skin by rarity, in ROY; what a skin for every weapon and one made for a weapon cost is the game's `skinPrice`. */
export const SKIN_RARITIES: Readonly<Record<SkinRarity, { label: string; price: number }>> = {
  common: { label: RARITIES_OF_GAME.common.name, price: RARITIES_OF_GAME.common.price },
  rare: { label: RARITIES_OF_GAME.rare.name, price: RARITIES_OF_GAME.rare.price },
  epic: { label: RARITIES_OF_GAME.epic.name, price: RARITIES_OF_GAME.epic.price },
  legendary: { label: RARITIES_OF_GAME.legendary.name, price: RARITIES_OF_GAME.legendary.price },
}

export { TYPE_FACTORS } from "@/game/data/pricing"

/** The skins for sale under each model of weapon, as the game sells them, commonest first: the base look is left out, every player owns it. */
const SOLD = Object.entries(KINGDOM_ARMS).map(([weapon, { model }]) => ({ model, skins: skinsOf(weapon).filter(({ id }) => id !== COMMON_SKIN) }))

/** The skins made for one model of weapon only. */
export const MADE_SKINS: Readonly<Record<string, readonly SkinDefinition[]>> = Object.fromEntries(
  SOLD.map(({ model, skins }) => [model, skins.filter((skin) => !skin.universal)]),
)

/** The skins bought once for every weapon, as the first arm of the kingdom sells them: the game sells the same ones under every arm. */
export const UNIVERSAL_SKINS: readonly SkinDefinition[] = (SOLD[0]?.skins ?? []).filter((skin) => skin.universal)
