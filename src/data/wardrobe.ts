import { WARDROBE } from "@/data/wardrobe-catalogue"
import type { Outfit, SoldierLook, WardrobePiece, WardrobeRarity, WardrobeSlot } from "@/types/wardrobe"
import type { IconName } from "@/components/icons/pixel-icon"

export interface SlotMeta {
  label: string
  icon: IconName
  description: string
}

/** The eight slots of the soldier, in the order the catalogue lists them, with what each says of itself. */
export const SLOTS: Readonly<Record<WardrobeSlot, SlotMeta>> = {
  helmet: { label: "Casque", icon: "helmet", description: "Ce que la tête porte : casque, capuche ou casquette." },
  face: { label: "Visage", icon: "face", description: "Le visage du soldat : masque, cagoule ou barbe." },
  top: { label: "Haut", icon: "shirt", description: "Le haut du corps : treillis, gilet ou veste." },
  pants: { label: "Pantalon", icon: "pants", description: "Le bas du corps : pantalon de combat ou civilian." },
  gloves: { label: "Gants", icon: "gloves", description: "Les mains : gants tactiques ou nues." },
  boots: { label: "Bottes", icon: "boots", description: "Les pieds : rangers ou chaussures de terrain." },
  back: { label: "Dos", icon: "backpack", description: "Ce que le dos porte : sac, cape ou équipement." },
  patch: { label: "Écusson", icon: "patch", description: "L'écusson cousu sur l'épaule." },
}

export const SLOT_ORDER: readonly WardrobeSlot[] = ["helmet", "face", "top", "pants", "gloves", "boots", "back", "patch"]

/** The soldier every player starts with: the first outfit of the Royaume. */
export const BASE_SOLDIER: Outfit = WARDROBE[0]?.outfits[0] as Outfit

/** The rarity of a piece: what it says, what it costs alone, and the share off when it comes with its whole outfit. */
export const RARITIES: Readonly<
  Record<
    WardrobeRarity,
    {
      label: string
      price: number
      whole: number
    }
  >
> = {
  common: { label: "Commune", price: 120, whole: 0.3 },
  rare: { label: "Rare", price: 300, whole: 0.2 },
  epic: { label: "Épique", price: 700, whole: 0.15 },
  legendary: { label: "Légendaire", price: 1500, whole: 0.1 },
  exclusive: { label: "Exclusif", price: 4000, whole: 0.05 },
}

/** The pieces no one buys: the base soldier, which every player starts with. */
export const FREE_PIECES: ReadonlySet<string> = new Set(Object.values(BASE_SOLDIER.pieces))

export const collectionOf = (piece: string) => WARDROBE.find((collection) => collection.pieces.some((item) => item.id === piece))

export const pieceOf = (id: string) => {
  for (const collection of WARDROBE) {
    const piece = collection.pieces.find((item) => item.id === id)
    if (piece) return { ...piece, collection }
  }
  return null
}

/** Price of a piece in ROY, `null` when it is not for sale: a free one, or one nobody knows. */
export const piecePrice = (piece: string) => {
  const collection = collectionOf(piece)
  return !collection || FREE_PIECES.has(piece) ? null : RARITIES[collection.rarity].price
}

/** What an outfit still costs its buyer: the pieces to buy, their price alone, and their price together. */
export const outfitDeal = (outfit: Outfit, owned: readonly string[]) => {
  const missing = SLOT_ORDER.map((slot) => outfit.pieces[slot] ?? "").filter((piece) => piece && !FREE_PIECES.has(piece) && !owned.includes(piece))
  const whole = (piece: string) => {
    const collection = collectionOf(piece)
    return Math.round((piecePrice(piece) ?? 0) * (1 - (collection ? RARITIES[collection.rarity].whole : 0)))
  }
  return {
    missing,
    full: missing.reduce((sum, piece) => sum + (piecePrice(piece) ?? 0), 0),
    price: missing.reduce((sum, piece) => sum + whole(piece), 0),
  }
}

/** Whether a player may wear an outfit whole: every piece of it is free or held. */
export const outfitHeld = (outfit: Outfit, owned: readonly string[]) => outfitDeal(outfit, owned).missing.length === 0

/** Whether a player may wear a piece: nothing, a free one, or one they hold. */
export const canWear = (piece: string, owned: readonly string[]) => !piece || FREE_PIECES.has(piece) || owned.includes(piece)

/** The pieces a look wears, as the preview dresses them. */
export const wornPieces = (look: SoldierLook) => Object.values(look).filter(Boolean)

/** The outfit a look is, when it is one whole; `null` for a mix. */
export const outfitOf = (look: SoldierLook): Outfit | null => {
  const key = (pieces: SoldierLook) => SLOT_ORDER.map((slot) => pieces[slot] ?? "").join("|")
  for (const collection of WARDROBE) {
    const outfit = collection.outfits.find((item) => key(item.pieces) === key(look))
    if (outfit) return outfit
  }
  return null
}

export const piecesOfSlot = (slot: WardrobeSlot): readonly (WardrobePiece & { collection: (typeof WARDROBE)[number] })[] =>
  WARDROBE.flatMap((collection) => collection.pieces.filter((piece) => piece.slot === slot).map((piece) => ({ ...piece, collection })))

/** The collection an outfit belongs to. */
export const collectionOfOutfit = (outfit: Outfit) =>
  WARDROBE.find((collection) => collection.outfits.some((item) => item.number === outfit.number && item.name === outfit.name))

/** Where the game's pictures of the wardrobe stand: a piece alone, or close on the soldier. */
export const pictureOf = (piece: string, kind: "piece" | "closeup" = "closeup") => `/assets/pictures/wardrobe/${kind}-${piece}.png`
