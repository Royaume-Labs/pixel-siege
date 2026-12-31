/*
 * BOUTIQUE, skins personnage: every skin complete, to buy at once with a
 * share off; and the skins given, to take. The page of a skin shows it on
 * the soldier with what it holds, its pieces to buy one by one; the page of
 * a piece, that piece on the soldier. Escape goes back a level at each page.
 */
import { useEffect, useState } from "react"
import { outfitByKey, outfitKey, WARDROBE_SLOTS, type Outfit } from "@/game/data/wardrobe"
import type { WardrobeAccount, WardrobePurchase } from "@/shared/types/wardrobe"
import { Button } from "@/ui/components/button"
import { PageScreen } from "@/ui/components/page-screen"
import { OutfitGrid } from "@/ui/screens/outfit-grid"
import { OutfitPage, type PieceRef } from "@/ui/screens/outfit-page"
import { PiecePage } from "@/ui/screens/piece-page"
import type { WardrobeScreenProps } from "@/ui/screens/wardrobe-screen"
import { soldCollections } from "@/ui/screens/wardrobe-wording"

/** The shop sells what the wardrobe dresses the soldier with, whole outfits, and hands the gifts over. */
export type WardrobeShopScreenProps = WardrobeScreenProps & {
  /** `null` until the server has answered, or where nothing is sold. */
  account: WardrobeAccount | null
  onRefresh: () => void
  onBuyOutfit: (collection: string, number: number) => Promise<WardrobePurchase | "failed">
  /** Buys one piece, from the page of its skin or from its own page. */
  onBuy: (piece: string) => Promise<WardrobePurchase | "failed">
  /** Takes a skin the player was given, as `collection:number`. */
  onClaimGift: (gift: string) => Promise<WardrobePurchase | "failed">
  /** The gifts were said on the home and put off: the home says them no more. */
  onSeeGifts: () => void
  /** The skin whose page opens first, as `collection:number`. */
  opened?: string
}

export const WardrobeShopScreen = ({ collections, onBuyOutfit, onClaimGift, opened: first, onRefresh, onBack, ...rest }: WardrobeShopScreenProps) => {
  /** The skin whose page is open, `null` while the list is shown. */
  const [opened, setOpened] = useState<Outfit | null>(() => (first ? (outfitByKey(first) ?? null) : null))
  /** The piece of that skin whose page is open, `null` while the skin's page is shown. */
  const [piece, setPiece] = useState<PieceRef | null>(null)
  const sold = soldCollections(collections)
  const look = { ...rest.defaults, ...rest.saved.look }
  // Nothing is owned until the server has said so: the prices are shown, the purchase waits.
  const owned = rest.account ? rest.owned : new Set<string>()
  /** The skins given and not taken yet. */
  const gifts = (rest.account?.gifts ?? []).flatMap((key) => outfitByKey(key) ?? [])

  const given = new Set(gifts.map(outfitKey))

  useEffect(() => {
    // The casino moves the balance too.
    onRefresh()
  }, [onRefresh])

  if (sold.length === 0) {
    return (
      <PageScreen title="BOUTIQUE" subtitle="Skins personnage" onBack={onBack}>
        <p className="ui-note">Aucune pièce à vendre pour le moment.</p>
      </PageScreen>
    )
  }

  // A level back each: a piece to its skin, a skin to the list, the list to the shop's home.
  if (opened && piece) {
    return (
      <PiecePage
        piece={piece}
        skin={opened.name}
        owned={owned}
        account={rest.account}
        createPreview={rest.createPreview}
        defaults={rest.defaults}
        saved={rest.saved}
        onChange={rest.onChange}
        onBuy={rest.onBuy}
        onBack={() => setPiece(null)}
      />
    )
  }

  if (opened) {
    const collection = sold.find(({ id }) => id === opened.collection) ?? sold[0]!

    return (
      <OutfitPage
        outfit={opened}
        collection={collection}
        owned={owned}
        account={rest.account}
        createPreview={rest.createPreview}
        worn={WARDROBE_SLOTS.every((slot) => look[slot] === opened.pieces[slot])}
        gift={given.has(outfitKey(opened))}
        onBuy={() => onBuyOutfit(opened.collection, opened.number)}
        onBuyPiece={rest.onBuy}
        onClaim={() => onClaimGift(outfitKey(opened))}
        onWear={() => rest.onChange({ ...rest.saved, look: opened.pieces })}
        onPiece={setPiece}
        onBack={() => setOpened(null)}
      />
    )
  }

  return (
    <PageScreen title="BOUTIQUE" subtitle="Skins personnage" full fill onBack={onBack}>
      {gifts.length > 0 && (
        <div className="shop__gift" role="status">
          <span className="shop__gift-text">
            <b>Vous avez {gifts.length > 1 ? "des cadeaux" : "un cadeau"}</b> : {gifts.map(({ name }) => name).join(", ")} vous{" "}
            {gifts.length > 1 ? "sont offerts" : "est offert"}.
          </span>
          {gifts.map((outfit) => (
            <Button key={outfitKey(outfit)} variant="primary" onClick={() => setOpened(outfit)}>
              {gifts.length > 1 ? outfit.name : "RÉCUPÉRER"}
            </Button>
          ))}
        </div>
      )}
      <OutfitGrid collections={sold} owned={rest.account ? owned : null} look={look} gifts={given} onOpen={setOpened} />
    </PageScreen>
  )
}
