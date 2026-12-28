/*
 * BOUTIQUE, skins personnage: every skin complete, to buy at once with a
 * share off, or its pieces one by one; and the skins given, to take. The
 * page of a skin shows it on the soldier with what it holds.
 */
import { useEffect, useState } from "react"
import { OUTFIT_DISCOUNTS, outfitByKey, outfitKey, WARDROBE_SLOTS, type Outfit } from "@/game/data/wardrobe"
import type { WardrobePurchase } from "@/shared/types/wardrobe"
import { Button } from "@/ui/components/button"
import { PageScreen } from "@/ui/components/page-screen"
import { OutfitGrid } from "@/ui/screens/outfit-grid"
import { OutfitPage, type PieceRef } from "@/ui/screens/outfit-page"
import { PiecesShop } from "@/ui/screens/pieces-shop"
import type { WardrobeScreenProps } from "@/ui/screens/wardrobe-screen"
import { soldCollections } from "@/ui/screens/wardrobe-wording"

/** The shop sells what the wardrobe dresses the soldier with, whole outfits, and hands the gifts over. */
export type WardrobeShopScreenProps = WardrobeScreenProps & {
  onBuyOutfit: (collection: string, number: number) => Promise<WardrobePurchase | "failed">
  /** Takes a skin the player was given, as `collection:number`. */
  onClaimGift: (gift: string) => Promise<WardrobePurchase | "failed">
  /** The skin whose page opens first, as `collection:number`. */
  opened?: string
}

type Mode = "outfits" | "pieces"

const SHARES = Object.values(OUTFIT_DISCOUNTS)
const MOST = Math.round(Math.max(...SHARES) * 100)
const LEAST = Math.round(Math.min(...SHARES) * 100)
const NOTES: Readonly<Record<Mode, string>> = {
  outfits: `Skin complet : ${MOST}\u00a0% de moins sur les plus communs, ${LEAST}\u00a0% sur les plus rares.`,
  pieces: "Chaque pièce à son prix ; le skin complet en prend une part, plus grande quand il est commun.",
}

export function WardrobeShopScreen({ collections, onBuyOutfit, onClaimGift, opened: first, onRefresh, onBack, ...rest }: WardrobeShopScreenProps) {
  const [mode, setMode] = useState<Mode>("outfits")
  /** The collection to show first in the pieces, after leaving a skin's page. */
  const [focus, setFocus] = useState<string | undefined>()
  /** The piece to try on first in the pieces, asked from the contents of a skin. */
  const [picked, setPicked] = useState<PieceRef | null>(null)
  /** The skin whose page is open, `null` while the list is shown. */
  const [opened, setOpened] = useState<Outfit | null>(() => (first ? (outfitByKey(first) ?? null) : null))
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
        onClaim={() => onClaimGift(outfitKey(opened))}
        onWear={() => rest.onChange({ ...rest.saved, look: opened.pieces })}
        onPieces={() => {
          setPicked(null)
          setFocus(opened.collection)
          setMode("pieces")
          setOpened(null)
        }}
        onPiece={(piece) => {
          setPicked(piece)
          setFocus(undefined)
          setMode("pieces")
          setOpened(null)
        }}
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
      <div className="shop-character__bar">
        <div className="rooms__privacy" role="group" aria-label="Affichage">
          <Button aria-pressed={mode === "outfits"} onClick={() => setMode("outfits")}>
            SKINS COMPLETS
          </Button>
          <Button
            aria-pressed={mode === "pieces"}
            onClick={() => {
              setPicked(null)
              setFocus(undefined)
              setMode("pieces")
            }}
          >
            PIÈCES SÉPARÉES
          </Button>
        </div>
        <p className="ui-note">{NOTES[mode]}</p>
      </div>
      {mode === "outfits" ? (
        <OutfitGrid collections={sold} owned={owned} look={look} createPreview={rest.createPreview} gifts={given} onOpen={setOpened} />
      ) : (
        <PiecesShop
          slots={rest.slots}
          collections={sold}
          defaults={rest.defaults}
          account={rest.account}
          owned={owned}
          createPreview={rest.createPreview}
          saved={rest.saved}
          onChange={rest.onChange}
          onBuy={rest.onBuy}
          focus={focus}
          picked={picked}
        />
      )}
    </PageScreen>
  )
}
