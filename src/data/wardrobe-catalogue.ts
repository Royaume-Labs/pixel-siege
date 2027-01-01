import { WARDROBE_COLLECTIONS, rarityOfPiece } from "@/game/data/wardrobe"
import type { WardrobeCollection, WardrobePiece, WardrobeRarity, WardrobeSlot } from "@/types/wardrobe"

/** The eight slots of the soldier, in the order the catalogue of the game lists them. */
export const SLOT_ORDER: readonly WardrobeSlot[] = ["helmet", "face", "top", "pants", "gloves", "boots", "back", "patch"]

const KNOWN_SLOTS: readonly string[] = SLOT_ORDER

const isSlot = (slot: string): slot is WardrobeSlot => KNOWN_SLOTS.includes(slot)

/** A piece as the soldier wears it; the game's tool refuses a delivery that wears a piece on no slot of the soldier. */
const pieceOf = ({ id, slot, name }: { id: string; slot: string; name: string }): WardrobePiece => {
  if (!isSlot(slot)) throw new RangeError(`The piece "${id}" is worn on no slot of the soldier: "${slot}"`)
  return { id, slot, name }
}

/** The rarity of a collection: that of its pieces for sale, which the game keeps by piece; a free piece has none. */
const rarityOf = (pieces: readonly { id: string }[]): WardrobeRarity => {
  for (const { id } of pieces) {
    const rarity = rarityOfPiece(id)
    if (rarity) return rarity
  }
  throw new RangeError("No piece of the collection is for sale: the game gives it no rarity")
}

/**
 * Every collection of the wardrobe as the game's catalogue describes them:
 * the vestiaire shows what the player holds of them, the boutique sells the
 * rest. The game keeps the collections once, in `wardrobe-catalogue.json`.
 */
export const WARDROBE: readonly WardrobeCollection[] = WARDROBE_COLLECTIONS.map((collection) => ({
  ...collection,
  rarity: rarityOf(collection.pieces),
  pieces: collection.pieces.map(pieceOf),
}))
