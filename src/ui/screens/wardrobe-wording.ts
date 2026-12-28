import { piecePrice, rarityOfPiece, SLOT_LABELS, type WardrobeRarity } from "@/game/data/wardrobe"
import type { WardrobeCollection } from "@/ui/screens/wardrobe-screen"

/** What the slots of the wardrobe are called, as the player reads them. */
export { SLOT_LABELS }

/** The name of a collection without its note in brackets. */
export const shortName = (name: string) => name.replace(/ \(.*\)$/, "")

/** The collections with a piece for sale: the bots of the kingdom are free. */
export const soldCollections = (collections: readonly WardrobeCollection[]) =>
  collections.filter(({ pieces }) => pieces.some(({ id }) => piecePrice(id) !== null))

/** How a collection is sold: the rarity of its pieces, `common` where none is sold. */
export const rarityOfCollection = ({ pieces }: WardrobeCollection): WardrobeRarity => {
  const sold = pieces.find(({ id }) => piecePrice(id) !== null)
  return (sold && rarityOfPiece(sold.id)) || "common"
}
