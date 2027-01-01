import type { BoostId } from "@/types/profile"

/** An arm a run can give: the model it takes, and the type its skins are priced by. */
export interface Arm {
  id: string
  model: string
  name: string
  type: string
}

export type SkinRarity = "common" | "rare" | "epic" | "legendary"

export interface SkinDefinition {
  id: string
  name: string
  rarity: SkinRarity
  /** Bought once for every weapon; otherwise made for one model only. */
  universal?: boolean
  /** Has a map of what shines. */
  glow?: boolean
  /** Frames stacked in the image, frames a second, and vertical repeat. */
  anim?: readonly number[]
}

/** How the ownership of a skin is written down: `*:id` for every weapon, else `weapon:id` for one. */
export type SkinKey = string

export interface ShotFinish {
  id: string
  name: string
  rarity: SkinRarity
}

/** A part of the base of a weapon: the bone of the body it follows, and where it stands on it. */
export interface WeaponPart {
  id: string
  on: "weapon" | "mag"
  at: readonly [number, number, number]
  turn?: readonly [number, number, number, number]
}

export type CrateId = "kingdom" | "noble" | "royal"

export interface CrateDefinition {
  id: CrateId
  name: string
  /** The chest of the owner the crate is shown as: `loot/chest-<model>`. */
  model: CrateId
  /** Price in ROY, charged by the server. */
  price: number
  /** Share of a second item, and of a third tried only once the second came. */
  bonus: {
    second: number
    third: number
  }
  /** Share of an item by rarity; the shares sum to 1. */
  odds: Readonly<Record<SkinRarity, number>>
  /** The boost the crate drops, and what a duplicate becomes. */
  boost: BoostId
}

export type CrateDropKind = "skin" | "piece" | "boost" | "finish"

/** One item a crate gave, as the server drew it. */
export interface CrateDrop {
  kind: CrateDropKind
  id: string
  rarity: SkinRarity
  /** Weapon of a skin made for one weapon; `null` for a universal skin, a piece, a boost or a finish. */
  weapon: string | null
}

export interface CrateContent {
  rarity: SkinRarity
  kind: CrateDropKind
  /** Share of one item, in percent. */
  chance: number
  /** What the roll can give, each with the same odds. */
  items: readonly CrateContentItem[]
}

export interface CrateContentItem {
  id: string
  name: string
  weapon: string | null
}

/** What an opening of a crate is worth against its price. */
export interface CrateValue {
  price: number
  /** The expected value of one opening, in ROY. */
  average: number
  /** The most one opening can give: three items at the dearest one the crate holds. */
  best: number
  /** The one sure item at the cheapest it can be. */
  worst: number
  /** Share of openings whose items together are worth less than the price. */
  lossChance: number
  winChance: number
}
