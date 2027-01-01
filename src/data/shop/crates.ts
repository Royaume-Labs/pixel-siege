import type { CrateDefinition, CrateId } from "@/types/shop"

/** The three crates of the shop, sold for ROY: one item for sure, a second and a third by luck. */
export const CRATES: Readonly<Record<CrateId, CrateDefinition>> = {
  kingdom: {
    id: "kingdom",
    name: "COFFRE ROYAUME",
    model: "kingdom",
    price: 750,
    bonus: { second: 0.55, third: 0.18 },
    odds: { common: 0.85, rare: 0.13, epic: 0.02, legendary: 0 },
    boost: "xp-30",
  },
  noble: {
    id: "noble",
    name: "COFFRE NOBLE",
    model: "noble",
    price: 1500,
    bonus: { second: 0.62, third: 0.34 },
    odds: { common: 0.55, rare: 0.35, epic: 0.09, legendary: 0.01 },
    boost: "xp-60",
  },
  royal: {
    id: "royal",
    name: "COFFRE ROYAL",
    model: "royal",
    price: 4000,
    bonus: { second: 0.69, third: 0.48 },
    odds: { common: 0.2, rare: 0.45, epic: 0.25, legendary: 0.1 },
    boost: "xp-180",
  },
}

/** The measures of the chest of each crate, in metres as the game's owner modelled it: where its pivot stands over the ground, its halves, its height. */
export const CRATE_SHAPES: Readonly<
  Record<
    CrateId,
    {
      base: number
      halfX: number
      halfZ: number
      height: number
    }
  >
> = {
  kingdom: { base: 0.6125, halfX: 0.7719, halfZ: 0.5875, height: 1.2406 },
  noble: { base: 0.6125, halfX: 0.7719, halfZ: 0.5719, height: 1.2281 },
  royal: { base: 0.6125, halfX: 0.7469, halfZ: 0.625, height: 1.2406 },
}
