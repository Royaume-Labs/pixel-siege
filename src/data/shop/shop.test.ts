import { describe, expect, it } from "vitest"
import { ARMS } from "@/data/shop/arms"
import { crateContents, crateValue, openCrate, skinOfDrop } from "@/data/shop/crate/odds"
import { ALL_WEAPONS, skinKey, skinPrice } from "@/data/shop/skin-offers"
import { outfitDeal } from "@/data/wardrobe"
import { WARDROBE } from "@/data/wardrobe-catalogue"

const m4a1 = ARMS[0]!

describe("the skins of the weapons", () => {
  it("prices a universal skin by its rarity alone and a made one by the type of its weapon", () => {
    const universal = skinOfDrop({ kind: "skin", id: "pixel-arcade", rarity: "rare", weapon: null }).skin
    const made = skinOfDrop({ kind: "skin", id: "lion-royal", rarity: "legendary", weapon: m4a1.id }).skin
    expect(skinPrice(m4a1, universal)).toBe(750 * 3)
    expect(skinPrice(m4a1, made)).toBe(5000)
    expect(skinKey(m4a1, universal)).toBe(`${ALL_WEAPONS}:pixel-arcade`)
    expect(skinKey(m4a1, made)).toBe("rifle:lion-royal")
  })
})

describe("the crates", () => {
  it("figures the kingdom crate as the game does", () => {
    expect(crateValue("kingdom")).toMatchObject({ price: 750, average: 529, best: 18000, worst: 120 })
  })

  it("lists a row per rarity that can come and per kind, with shares that sum to the odds", () => {
    const rows = crateContents("royal")
    expect(rows).toHaveLength(16)
    const byRarity = new Map<string, number>()
    for (const row of rows) byRarity.set(row.rarity, (byRarity.get(row.rarity) ?? 0) + row.chance)
    expect(Math.round(byRarity.get("legendary") ?? 0)).toBe(10)
    for (const row of rows) expect(row.items.length, `${row.rarity} ${row.kind}`).toBeGreaterThan(0)
  })

  it("gives one item for sure, and a piece that comes as the boost once held", () => {
    const draws = [0, 0, 0, 0.99]
    const drops = openCrate(
      "kingdom",
      // A draw of 0 lands on the commonest rarity and the first kind; the one after refuses the second item.
      () => draws.shift() ?? 0.99,
      () => true,
    )
    expect(drops).toHaveLength(1)
    expect(drops[0]).toMatchObject({ kind: "boost", rarity: "common", weapon: null })
  })
})

describe("the outfits", () => {
  it("sells a whole outfit with the share off its rarity, and nothing once held", () => {
    const knights = WARDROBE.find((collection) => collection.id === "knights")
    const outfit = knights?.outfits[0]
    if (!outfit) throw new Error("No knights in the catalogue")
    const deal = outfitDeal(outfit, [])
    expect(deal.missing).toHaveLength(8)
    expect(deal.full).toBe(8 * 700)
    expect(deal.price).toBe(Math.round(8 * 700 * 0.85))
    expect(outfitDeal(outfit, deal.missing)).toMatchObject({
      missing: [],
      full: 0,
      price: 0,
    })
  })
})
