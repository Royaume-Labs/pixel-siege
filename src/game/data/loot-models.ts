/*
 * The models of the loot: the chests of the owner, those of the places of the
 * kingdom and the crates the shop sells, with what each measures, and the
 * items. `chest-models.json` is written by `tools/loot/import-chests.ts`.
 */
import { deepFreeze } from "@/shared/utils/deep-freeze"
import measures from "@/game/data/chest-models.json" with { type: "json" }

export type ChestStyle = keyof typeof measures

export const CHEST_STYLES = Object.keys(measures) as ChestStyle[]

/** Model of the chest of a style. */
export const chestModel = (style: ChestStyle) => `chest-${style}`

export interface ChestShape {
  /** Height of the pivot over the ground: the lowest point of the model. */
  base: number
  /** Half width and half depth, front towards -z. */
  halfX: number
  halfZ: number
  height: number
}

export const CHEST_SHAPE: Readonly<Record<ChestStyle, ChestShape>> = deepFreeze(measures)

/** What a chest was called before the chests of the owner, by the place it stood in. */
const FORMER_STYLES: Readonly<Record<string, ChestStyle>> = deepFreeze({
  home: "ordinary",
  farm: "ordinary",
  military: "military",
  medical: "supply",
  shop: "ordinary",
  bank: "ordinary",
  industrial: "zombie",
})

/** The crates the shop sells alone: never met on the map, whatever a checkpoint or a session row named. */
const SHOP_CRATES: readonly ChestStyle[] = deepFreeze(["kingdom", "noble", "royal"])

/** The style of a chest of the map, whatever a checkpoint or a session row named it: the common one otherwise, and for a crate of the shop. */
export function chestStyle(style: string | undefined): ChestStyle {
  const named = CHEST_STYLES.find((candidate) => candidate === style) ?? FORMER_STYLES[style ?? ""]

  return named === undefined || SHOP_CRATES.includes(named) ? "ordinary" : named
}

/** Model of each thing picked up or found; a weapon shows its own. */
export const ITEM_MODELS: Readonly<Record<string, string>> = deepFreeze({
  health: "item-health",
  apple: "item-apple",
  ammo: "item-ammo",
  shield: "item-shield",
  points: "item-points",
  maxhp: "item-maxhp",
})
