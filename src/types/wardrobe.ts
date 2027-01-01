export type WardrobeSlot = "helmet" | "face" | "top" | "pants" | "gloves" | "boots" | "back" | "patch"

export type WardrobeRarity = "common" | "rare" | "epic" | "legendary" | "exclusive"

export interface WardrobePiece {
  id: string
  slot: WardrobeSlot
  name: string
}

/** What a slot wears: the id of a piece, `''` for nothing. */
export type SoldierLook = Readonly<Partial<Record<WardrobeSlot, string>>>

export interface Outfit {
  number: number
  name: string
  pieces: SoldierLook
}

export interface WardrobeCollection {
  id: string
  name: string
  category: string
  rarity: WardrobeRarity
  pieces: readonly WardrobePiece[]
  outfits: readonly Outfit[]
}
