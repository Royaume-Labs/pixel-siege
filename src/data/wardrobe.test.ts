import { describe, expect, it } from "vitest"
import {
  DEFAULT_LOOK,
  FREE_PIECES as FREE_OF_GAME,
  OUTFIT_DISCOUNTS,
  SLOT_LABELS,
  WARDROBE_COLLECTIONS,
  WARDROBE_RARITIES,
  WARDROBE_SLOTS,
  piecePrice as priced,
  rarityOfPiece,
} from "@/game/data/wardrobe"
import { closeUpPicture, piecePicture } from "@/game/data/wardrobe-pictures"
import { SLOT_ORDER, WARDROBE } from "@/data/wardrobe-catalogue"
import {
  BASE_SOLDIER,
  RARITIES,
  SLOTS,
  canWear,
  collectionOf,
  outfitDeal,
  outfitHeld,
  outfitOf,
  pictureOf,
  pieceOf,
  piecePrice,
  wornPieces,
} from "@/data/wardrobe"

describe("the collections of the wardrobe", () => {
  it("are those of the game's catalogue, whole", () => {
    expect(WARDROBE.map(({ id }) => id)).toEqual(WARDROBE_COLLECTIONS.map(({ id }) => id))
    for (const [at, collection] of WARDROBE.entries()) {
      const ofGame = WARDROBE_COLLECTIONS[at]
      expect(ofGame?.name, collection.id).toBe(collection.name)
      expect(ofGame?.category, collection.id).toBe(collection.category)
      expect(ofGame?.pieces, collection.id).toEqual(collection.pieces)
      expect(ofGame?.outfits, collection.id).toEqual(collection.outfits)
    }
  })

  it("take the rarity of their pieces, as the game sells them", () => {
    for (const collection of WARDROBE) {
      const paid = collection.pieces.filter(({ id }) => !FREE_OF_GAME.has(id))
      expect(paid.length, collection.id).toBeGreaterThan(0)
      for (const { id } of paid) expect(rarityOfPiece(id), id).toBe(collection.rarity)
    }
    expect(WARDROBE.find(({ id }) => id === "bots")?.rarity).toBe("exclusive")
    expect(WARDROBE.find(({ id }) => id === "kingdom")?.rarity).toBe("common")
  })

  it("name the slots as the game names them, in its order", () => {
    expect(SLOT_ORDER).toEqual(WARDROBE_SLOTS)
    for (const slot of SLOT_ORDER) expect(SLOTS[slot].label, slot).toBe(SLOT_LABELS[slot])
    expect(Object.keys(SLOTS)).toEqual([...SLOT_ORDER])
  })
})

describe("the soldier of base", () => {
  it("is the first outfit of the Royaume, the pieces every player starts with", () => {
    expect(BASE_SOLDIER.pieces).toEqual(DEFAULT_LOOK)
    expect(BASE_SOLDIER.name).toBe(WARDROBE[0]?.outfits[0]?.name)
    expect(Object.values(BASE_SOLDIER.pieces).every((piece) => piecePrice(piece) === null)).toBe(true)
    expect(canWear("helmet_01", [])).toBe(true)
    expect(canWear("knights_helmet_01", [])).toBe(false)
  })
})

describe("the rarities", () => {
  it("say what the game says, charge what it charges, and take off what it takes off", () => {
    expect(Object.keys(RARITIES)).toEqual(Object.keys(WARDROBE_RARITIES))
    for (const [id, { label, price, whole }] of Object.entries(RARITIES)) {
      const ofGame = Object.entries(WARDROBE_RARITIES).find(([key]) => key === id)?.[1]
      expect(label, id).toBe(ofGame?.name)
      expect(price, id).toBe(ofGame?.price)
      expect(whole, id).toBe(Object.entries(OUTFIT_DISCOUNTS).find(([key]) => key === id)?.[1])
    }
  })

  it("price a piece as the game does", () => {
    for (const { pieces } of WARDROBE) {
      for (const { id } of pieces) expect(piecePrice(id), id).toBe(priced(id))
    }
    expect(piecePrice("nowhere")).toBeNull()
  })
})

describe("an outfit", () => {
  const knights = WARDROBE.find(({ id }) => id === "knights")

  it("is found by the look it is, with the collection it belongs to", () => {
    if (!knights) throw new Error("No knights in the catalogue")
    const outfit = knights.outfits[0]
    if (!outfit) throw new Error("No outfit of the knights")
    expect(outfitOf(outfit.pieces)).toEqual(outfit)
    expect(outfitOf({ ...outfit.pieces, top: "" })).toBeNull()
    expect(collectionOf(outfit.pieces.helmet ?? "")?.id).toBe("knights")
    expect(pieceOf(outfit.pieces.helmet ?? "")?.collection.id).toBe("knights")
    expect(pieceOf("nowhere")).toBeNull()
    expect(wornPieces({ ...outfit.pieces, top: "" })).toHaveLength(7)
  })

  it("is worn whole only once every piece is free or held", () => {
    const outfit = knights?.outfits[0]
    if (!outfit) throw new Error("No outfit of the knights")
    expect(outfitHeld(outfit, [])).toBe(false)
    expect(outfitDeal(outfit, []).missing).toHaveLength(8)
    expect(outfitHeld(outfit, outfitDeal(outfit, []).missing)).toBe(true)
  })
})

describe("the pictures of the wardrobe", () => {
  it("stand where the game serves them, or nowhere where it drew none", () => {
    for (const kind of ["piece", "closeup"] as const) {
      for (const { pieces } of WARDROBE)
        for (const { id } of pieces) expect(pictureOf(id, kind), `${kind} ${id}`).toBe(kind === "closeup" ? closeUpPicture(id) : piecePicture(id))
    }
    expect(pictureOf("helmet_01", "piece")).toBe(piecePicture("helmet_01"))
    expect(pictureOf("helmet_01", "piece")).toContain("piece-helmet_01.png")
    expect(pictureOf("nowhere")).toBeNull()
  })
})
