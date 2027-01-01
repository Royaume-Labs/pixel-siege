import { describe, expect, it } from "vitest"
import { CHEST_SHAPE } from "@/game/data/loot-models"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { CRATES as GAME_CRATES, crateContents as drawn, crateValue as valued, openCrate as opened } from "@/game/data/crates"
import { SHOT_FINISHES as FINISHES_OF_GAME } from "@/game/data/shot-finishes"
import { COMMON_SKIN, skinFile as laid, skinPrice as priced, skinsOf as sold } from "@/game/data/skins"
import { ARM_TYPES } from "@/data/shop/arm-types"
import { ARMS } from "@/data/shop/arms"
import { crateItemOf } from "@/data/shop/crate/items"
import { crateContents, crateValue, openCrate, skinOfDrop } from "@/data/shop/crate/odds"
import { CRATES, CRATE_SHAPES } from "@/data/shop/crates"
import { SHOT_FINISHES } from "@/data/shop/finishes"
import { ALL_WEAPONS, skinFile, skinKey, skinPrice, skinsOf } from "@/data/shop/skin-offers"
import type { CrateDrop, CrateDropKind } from "@/types/shop"
import { MADE_SKINS, UNIVERSAL_SKINS } from "@/data/shop/skins"
import { outfitDeal } from "@/data/wardrobe"
import { WARDROBE } from "@/data/wardrobe-catalogue"

const m4a1 = ARMS[0]

describe("the arms of the kingdom", () => {
  it("are those a run can give, under the name of their model", () => {
    expect(ARMS).toHaveLength(Object.keys(KINGDOM_ARMS).length)
    for (const arm of ARMS) {
      expect(KINGDOM_ARMS[arm.id]?.model, arm.id).toBe(arm.model)
      expect(KINGDOM_ARMS[arm.id]?.name, arm.id).toBe(arm.name)
    }
  })

  it("share one type for all the rifles, and each type has a name for its list, in the order they first come", () => {
    const types = [...new Set(ARMS.map((arm) => arm.type))]
    expect(types).toEqual(Object.keys(ARM_TYPES))
    expect(ARMS.filter(({ type }) => type === "FUSIL D'ASSAUT").map(({ name }) => name)).toEqual(["M4A1", "AK-47", "SCAR-H", "FAMAS"])
    expect(types.every((type) => ARM_TYPES[type] && ARM_TYPES[type] !== type)).toBe(true)
  })
})

describe("the skins of the weapons", () => {
  it("prices a universal skin by its rarity alone and a made one by the type of its weapon", () => {
    const universal = skinOfDrop({ kind: "skin", id: "pixel-arcade", rarity: "rare", weapon: null }).skin
    const made = skinOfDrop({ kind: "skin", id: "lion-royal", rarity: "legendary", weapon: m4a1.id }).skin
    expect(skinPrice(m4a1, universal)).toBe(750 * 3)
    expect(skinPrice(m4a1, made)).toBe(5000)
    expect(skinKey(m4a1, universal)).toBe(`${ALL_WEAPONS}:pixel-arcade`)
    expect(skinKey(m4a1, made)).toBe("rifle:lion-royal")
  })

  it("are sold as the game sells them, at the price the game asks, the base look left out", () => {
    for (const arm of ARMS) {
      const mine = skinsOf(arm.model)
      expect(mine, arm.id).toEqual(sold(arm.id).filter(({ id }) => id !== COMMON_SKIN))
      expect(
        mine.some(({ id }) => id === COMMON_SKIN),
        arm.id,
      ).toBe(false)
      for (const skin of mine) expect(skinPrice(arm, skin), `${arm.id}:${skin.id}`).toBe(priced(arm.id, skin.id))
    }
    expect(() => skinPrice(m4a1, { id: "nowhere", name: "", rarity: "common" })).toThrow()
  })

  it("count the universal ones once, sold under every arm", () => {
    const soldUnder = (model: string) =>
      skinsOf(model)
        .filter(({ universal }) => universal)
        .map(({ id }) => id)
    expect(UNIVERSAL_SKINS.map(({ id }) => id)).toEqual(soldUnder(m4a1.model))
    expect(Object.keys(MADE_SKINS)).toEqual(ARMS.map(({ model }) => model))
    for (const arm of ARMS) {
      expect(soldUnder(arm.model), arm.id).toEqual(UNIVERSAL_SKINS.map(({ id }) => id))
      expect(
        MADE_SKINS[arm.model]?.map(({ id }) => id),
        arm.id,
      ).toEqual(
        skinsOf(arm.model)
          .filter(({ universal }) => !universal)
          .map(({ id }) => id),
      )
    }
  })

  it("lie where the game lays their files", () => {
    for (const arm of ARMS) {
      for (const kind of ["", "-glow", "-icon"] as const) expect(skinFile(arm.model, "base", kind), `${arm.model}${kind}`).toBe(laid(arm.id, "base", kind))
    }
    expect(skinFile("m4a1", "lion-royal", "-icon")).toBe("/assets/textures/skins/m4a1/lion-royal-icon.png")
  })

  it("finish a shot in the colours the game holds", () => {
    expect(SHOT_FINISHES.map(({ id }) => id)).toEqual(FINISHES_OF_GAME.map(({ id }) => id))
    expect(SHOT_FINISHES).toHaveLength(12)
  })
})

describe("the crates", () => {
  it("are the game's, over the measures of their chests", () => {
    for (const id of ["kingdom", "noble", "royal"] as const) {
      expect(CRATES[id]).toEqual(GAME_CRATES.find((crate) => crate.id === id))
      expect(CRATE_SHAPES[id]).toEqual(CHEST_SHAPE[id])
    }
    expect([CRATES.kingdom.price, CRATES.noble.price, CRATES.royal.price]).toEqual([750, 1500, 4000])
  })

  it("figures the kingdom crate as the game does", () => {
    expect(crateValue("kingdom")).toMatchObject({ price: 750, average: 529, best: 18000, worst: 120 })
    expect(crateValue("royal")).toEqual(valued("royal"))
  })

  it("lists a row per rarity that can come and per kind, with shares that sum to the odds", () => {
    const rows = crateContents("royal")
    expect(rows).toHaveLength(16)
    expect(rows).toEqual(drawn("royal"))
    const byRarity = new Map<string, number>()
    for (const row of rows) byRarity.set(row.rarity, (byRarity.get(row.rarity) ?? 0) + row.chance)
    expect(Math.round(byRarity.get("legendary") ?? 0)).toBe(10)
    for (const row of rows) expect(row.items.length, `${row.rarity} ${row.kind}`).toBeGreaterThan(0)
  })

  it("gives one item for sure, and a piece that comes as the boost once held", () => {
    // A draw of 0 lands on the commonest rarity and the first kind; the one after refuses the second item.
    const drawsOf = () => {
      const draws = [0, 0, 0, 0.99]
      return () => draws.shift() ?? 0.99
    }
    const drops = openCrate("kingdom", drawsOf(), () => true)
    expect(drops).toHaveLength(1)
    expect(drops[0]).toMatchObject({ kind: "boost", rarity: "common", weapon: null })
    expect(drops).toEqual(opened("kingdom", drawsOf(), () => true))
  })

  it("name a drop under the arm that sells its skin, the first one for a skin made for every weapon", () => {
    expect(skinOfDrop({ kind: "skin", id: "pixel-arcade", rarity: "rare", weapon: null }).arm.id).toBe(m4a1.id)
    expect(skinOfDrop({ kind: "skin", id: "kings-eye", rarity: "legendary", weapon: "sniper" }).arm.name).toBe("AWP")
    expect(() => skinOfDrop({ kind: "skin", id: "kings-eye", rarity: "legendary", weapon: "smg" })).toThrow()
  })
})

describe("an item of a crate", () => {
  const drop = (kind: CrateDropKind, id: string, weapon: string | null = null): CrateDrop => ({ kind, id, rarity: "common", weapon })

  it("says a boost as the game names it, over the picture the game took of it", () => {
    expect(crateItemOf(drop("boost", "xp-30"))).toEqual({ name: "BOOST XP 30 MIN", kind: "Boost d'XP", picture: "/assets/pictures/boosts/xp-30.png" })
  })

  it("says a finish by its name, over the picture the game took of it", () => {
    expect(crateItemOf(drop("finish", "ember"))).toEqual({ name: "Braise", kind: "Finition de tir", picture: "/assets/pictures/finishes/ember.png" })
  })

  it("shows a skin on the arm it was made for, or on the first one when it is for every weapon", () => {
    expect(crateItemOf(drop("skin", "lion-royal", "rifle"))).toEqual({
      name: "Lion Royal",
      kind: "Skin de M4A1",
      picture: "/assets/textures/skins/m4a1/lion-royal-icon.png",
    })
    expect(crateItemOf(drop("skin", "pixel-arcade"))).toMatchObject({ name: "Pixel Arcade", kind: "Skin pour toutes les armes" })
  })

  it("draws a piece on the soldier, on the slot it is worn", () => {
    const piece = WARDROBE.find((collection) => collection.id === "knights")?.pieces[0]
    if (!piece) throw new Error("No knights in the catalogue")
    expect(crateItemOf(drop("piece", piece.id))).toEqual({ name: piece.name, kind: "Casque · Chevaliers", layers: { [piece.slot]: piece.id } })
    expect(crateItemOf(drop("piece", "nowhere"))).toEqual({ name: "nowhere", kind: "" })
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
    expect(outfitDeal(outfit, deal.missing)).toMatchObject({ missing: [], full: 0, price: 0 })
  })
})
