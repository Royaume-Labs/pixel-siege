import { FREE_PIECES as FREE_OF_GAME, OUTFIT_DISCOUNTS, SLOT_LABELS, WARDROBE_RARITIES, outfitPiecePrice, piecePrice as priced } from "@/game/data/wardrobe"
import { BODY_PICTURE, closeUpPicture, piecePicture } from "@/game/data/wardrobe-pictures"
import { SLOT_ORDER, WARDROBE } from "@/data/wardrobe-catalogue"
import type { IconName } from "@/components/icons/pixel-icon"
import type { Outfit, SoldierLook, WardrobePiece, WardrobeRarity, WardrobeSlot } from "@/types/wardrobe"

export { SLOT_ORDER }

export interface SlotMeta {
  label: string
  icon: IconName
  description: string
}

/** What a slot says of itself besides its name: the interface's own, the game naming a slot alone. */
const ABOUT: Readonly<Record<WardrobeSlot, Omit<SlotMeta, "label">>> = {
  helmet: { icon: "helmet", description: "Ce que la tête porte : casque, capuche ou casquette." },
  face: { icon: "face", description: "Le visage du soldat : masque, cagoule ou barbe." },
  top: { icon: "shirt", description: "Le haut du corps : treillis, gilet ou veste." },
  pants: { icon: "pants", description: "Le bas du corps : pantalon de combat ou civilian." },
  gloves: { icon: "gloves", description: "Les mains : gants tactiques ou nues." },
  boots: { icon: "boots", description: "Les pieds : rangers ou chaussures de terrain." },
  back: { icon: "backpack", description: "Ce que le dos porte : sac, cape ou équipement." },
  patch: { icon: "patch", description: "L'écusson cousu sur l'épaule." },
}

const slotMeta = (id: WardrobeSlot): SlotMeta => ({ label: SLOT_LABELS[id], ...ABOUT[id] })

/** The eight slots of the soldier, in the order the catalogue lists them, with what each says of itself. */
export const SLOTS: Readonly<Record<WardrobeSlot, SlotMeta>> = {
  helmet: slotMeta("helmet"),
  face: slotMeta("face"),
  top: slotMeta("top"),
  pants: slotMeta("pants"),
  gloves: slotMeta("gloves"),
  boots: slotMeta("boots"),
  back: slotMeta("back"),
  patch: slotMeta("patch"),
}

/** The soldier every player starts with: the first outfit of the Royaume. */
export const BASE_SOLDIER: Outfit = WARDROBE[0].outfits[0]

const rarity = (id: WardrobeRarity) => ({ label: WARDROBE_RARITIES[id].name, price: WARDROBE_RARITIES[id].price, whole: OUTFIT_DISCOUNTS[id] })

/** The rarity of a piece: what it says, what it costs alone, and the share off when it comes with its whole outfit. */
export const RARITIES: Readonly<Record<WardrobeRarity, { label: string; price: number; whole: number }>> = {
  common: rarity("common"),
  rare: rarity("rare"),
  epic: rarity("epic"),
  legendary: rarity("legendary"),
  exclusive: rarity("exclusive"),
}

/** The pieces no one buys: the base soldier, which every player starts with. */
export const FREE_PIECES: ReadonlySet<string> = FREE_OF_GAME

export const collectionOf = (piece: string) => WARDROBE.find((collection) => collection.pieces.some((item) => item.id === piece))

export const pieceOf = (id: string) => {
  for (const collection of WARDROBE) {
    const piece = collection.pieces.find((item) => item.id === id)
    if (piece) return { ...piece, collection }
  }
  return null
}

/** Price of a piece in ROY, `null` when it is not for sale: a free one, or one nobody knows. */
export const piecePrice = (piece: string): number | null => priced(piece)

/** What an outfit still costs its buyer: the pieces to buy, their price alone, and their price together. */
export const outfitDeal = (outfit: Outfit, owned: readonly string[]) => {
  const missing = SLOT_ORDER.map((slot) => outfit.pieces[slot] ?? "").filter((piece) => piece && !canWear(piece, owned))
  const full = missing.reduce((sum, piece) => sum + (piecePrice(piece) ?? 0), 0)
  const price = missing.reduce((sum, piece) => sum + (outfitPiecePrice(piece) ?? 0), 0)
  return { missing, full, price }
}

/** Whether a player may wear an outfit whole: every piece of it is free or held. */
export const outfitHeld = (outfit: Outfit, owned: readonly string[]) => outfitDeal(outfit, owned).missing.length === 0

/** Whether a player may wear a piece: nothing, a free one, or one they hold. */
export const canWear = (piece: string, owned: readonly string[]) => piece === "" || FREE_PIECES.has(piece) || owned.includes(piece)

/** The pieces a look wears, as the preview dresses them. */
export const wornPieces = (look: SoldierLook) => Object.values(look).filter(Boolean)

const lookKey = (pieces: SoldierLook) => SLOT_ORDER.map((slot) => pieces[slot] ?? "").join("|")

/** The outfit a look is, when it is one whole; `null` for a mix. */
export const outfitOf = (look: SoldierLook): Outfit | null => {
  for (const collection of WARDROBE) {
    const outfit = collection.outfits.find((item) => lookKey(item.pieces) === lookKey(look))
    if (outfit) return outfit
  }
  return null
}

export const piecesOfSlot = (slot: WardrobeSlot): readonly (WardrobePiece & { collection: (typeof WARDROBE)[number] })[] =>
  WARDROBE.flatMap((collection) => collection.pieces.filter((piece) => piece.slot === slot).map((piece) => ({ ...piece, collection })))

/** The collection an outfit belongs to. */
export const collectionOfOutfit = (outfit: Outfit) =>
  WARDROBE.find((collection) => collection.outfits.some((item) => item.number === outfit.number && item.name === outfit.name))

/** Where the picture of a piece stands, as the game serves it or asks it from its CDN: the soldier wearing it alone, or a close-up on its slot; `null` where the game has none. */
export const pictureOf = (piece: string, kind: "piece" | "closeup" = "closeup"): string | null =>
  kind === "closeup" ? closeUpPicture(piece) : piecePicture(piece)

/** The bare soldier, under every piece: the game's own picture. */
export const bodyPicture: string = BODY_PICTURE
