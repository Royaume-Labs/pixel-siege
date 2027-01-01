/*
 * The weapon skins of the shop: what exists, its rarity and its price. Shared
 * with the server, which alone decides what a player pays, owns and wears.
 * The base look of every weapon is a common skin owned by everyone.
 */
import { deepFreeze } from "@/shared/utils/deep-freeze"
import type { SkinLoadout } from "@/shared/types/skins"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import catalogue from "@/game/data/skin-catalogue.json" with { type: "json" }
import { TYPE_FACTORS } from "@/game/data/pricing"
import { WEAPONS } from "@/game/data/weapons"

export type SkinRarity = "common" | "rare" | "epic" | "legendary"

export const SKIN_RARITIES: Readonly<
  Record<
    SkinRarity,
    {
      name: string
      color: string
      price: number
    }
  >
> = deepFreeze({
  common: { name: "Commune", color: "#9a9aa5", price: 250 },
  rare: { name: "Rare", color: "#2d7fe0", price: 750 },
  epic: { name: "Épique", color: "#9b3fd0", price: 2000 },
  legendary: { name: "Légendaire", color: "#e8a317", price: 5000 },
})

export interface SkinDefinition {
  id: string
  /** Display name (French). */
  name: string
  rarity: SkinRarity
  /** Bought once for every weapon; otherwise made for one weapon only. */
  universal?: boolean
  /** Has a map of what shines. */
  glow?: boolean
  /** Frames stacked in the image, frames a second, and vertical repeat. */
  anim?: readonly number[]
}

// The type has its home under `shared/`: the server reads it too.
export type { SkinLoadout }

export const COMMON_SKIN = "base"
/** Stands for every weapon, in what is owned and where a skin is put on. */
export const ALL_WEAPONS = "*"
/** A skin for every weapon costs this many times the price for one. */
const UNIVERSAL_FACTOR = 3

const RANK = Object.keys(SKIN_RARITIES)

const BY_WEAPON: ReadonlyMap<string, readonly SkinDefinition[]> = new Map(
  Object.entries(KINGDOM_ARMS).map(([weapon, { model }]) => {
    const made = (catalogue as Record<string, unknown>)[model]
    const skins = [...((made ?? []) as SkinDefinition[])].sort((a, b) => RANK.indexOf(a.rarity) - RANK.indexOf(b.rarity))
    return [weapon, [{ id: COMMON_SKIN, name: "Standard", rarity: "common" }, ...skins]]
  }),
)

/** Skins of a weapon in play, commonest first; empty for any other id. */
export const skinsOf = (weapon: string): readonly SkinDefinition[] => BY_WEAPON.get(weapon) ?? []

export const skinOf = (weapon: string, id: string) => skinsOf(weapon).find((skin) => skin.id === id)

/** The files of a skin under `public/`, by `tools/weapons/import-skins.ts`. */
export const skinFile = (weapon: string, id: string, kind: "" | "-glow" | "-icon" = "") => {
  const { model } = KINGDOM_ARMS[weapon]!
  return `/assets/textures/skins/${model}/${id}${kind}.png`
}

/** How the ownership of a skin is written down. */
export const skinKey = (weapon: string, id: string) => `${skinOf(weapon, id)?.universal ? ALL_WEAPONS : weapon}:${id}`

/**
 * Price in ROY, or `null` when this skin is not for sale. A skin of one weapon
 * costs more on a stronger type of weapon.
 */
export const skinPrice = (weapon: string, id: string): number | null => {
  const skin = skinOf(weapon, id)

  if (!skin || id === COMMON_SKIN) return null

  const { price } = SKIN_RARITIES[skin.rarity]

  if (skin.universal) return price * UNIVERSAL_FACTOR

  const type = KINGDOM_ARMS[weapon]!.type ?? Object.values(WEAPONS).find((entry) => entry.id === weapon)!.type
  return Math.round((price * (TYPE_FACTORS[type] ?? 1)) / 50) * 50
}
