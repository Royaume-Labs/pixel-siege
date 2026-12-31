import { useMemo } from "react"
import type { useGame } from "@/app/use-game"
import { ownedLook } from "@/game/data/wardrobe"
import type { SavedWardrobe } from "@/ui/hooks/use-wardrobe"
import type { WardrobeOwnership } from "@/ui/hooks/use-wardrobe-account"

/** The catalogues of the wardrobe the game created: what a preview is drawn with. */
export type WardrobeParts = NonNullable<ReturnType<typeof useGame>["wardrobe"]>

/**
 * The wardrobe of the home: what is worn, read through what is owned (a piece
 * the player does not own never leaves the shop, not even one kept in the
 * saved look), and what the screens sell and dress the soldier with.
 */
export const useWardrobeSale = (wardrobe: WardrobeParts, savedWardrobe: SavedWardrobe, account: WardrobeOwnership) => {
  const worn = useMemo(() => ({ look: ownedLook(savedWardrobe.look, account.owned) }), [savedWardrobe.look, account.owned])
  // The wardrobe sells and dresses the soldier with the same pieces.
  const sale = { ...wardrobe, account: account.account, owned: account.owned, onBuy: account.buy, onRefresh: account.refresh }

  return { worn, sale }
}
