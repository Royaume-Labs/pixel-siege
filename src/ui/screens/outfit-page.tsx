/*
 * BOUTIQUE, skins personnage: the page of one skin. The soldier wears it on
 * the left, the purchase of the whole under it; what it holds on the right,
 * each piece a way to its own page.
 */
import { useRef, type CSSProperties } from "react"
import { canWear, nameOfPiece, outfitDeal, piecePrice, WARDROBE_RARITIES, WARDROBE_SLOTS, type Outfit } from "@/game/data/wardrobe"
import type { WardrobeAccount, WardrobePurchase } from "@/shared/types/wardrobe"
import { OutfitOffer } from "@/ui/components/outfit-offer"
import { PageScreen } from "@/ui/components/page-screen"
import { WardrobeStage } from "@/ui/components/wardrobe-stage"
import { RoyPrice } from "@/ui/components/wardrobe-offer"
import { useSoldierPictures, useSoldierPreview, type PictureShot, type SoldierPreview } from "@/ui/hooks/use-soldier-preview"
import type { Look } from "@/ui/hooks/use-wardrobe"
import type { WardrobeCollection } from "@/ui/screens/wardrobe-screen"
import { rarityOfCollection, shortName, SLOT_LABELS } from "@/ui/screens/wardrobe-wording"

/** A piece of the skin, as its page is opened. */
export interface PieceRef {
  id: string
  slot: string
  name: string
}

export interface OutfitPageProps {
  outfit: Outfit
  collection: WardrobeCollection
  owned: ReadonlySet<string>
  account: WardrobeAccount | null
  createPreview: (canvas: HTMLCanvasElement) => Promise<SoldierPreview>
  worn: boolean
  /** The skin was given to the player: its page hands it over. */
  gift: boolean
  onBuy: () => Promise<WardrobePurchase | "failed">
  onClaim: () => Promise<WardrobePurchase | "failed">
  onWear: () => void
  /** Opens the page of a piece, to try it on and buy it alone. */
  onPiece: (piece: PieceRef) => void
  /** Leaves for the pieces of every collection, to buy them one by one. */
  onPieces: () => void
  onBack: () => void
}

const tint = (color: string) => ({ "--rarity": color }) as CSSProperties

const BARE: Look = Object.fromEntries(WARDROBE_SLOTS.map((slot) => [slot, ""]))

export function OutfitPage({
  outfit,
  collection,
  owned,
  account,
  createPreview,
  worn,
  gift,
  onBuy,
  onClaim,
  onWear,
  onPiece,
  onPieces,
  onBack,
}: OutfitPageProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { preview, failed } = useSoldierPreview(createPreview, outfit.pieces, canvas)
  // Each piece alone on the bare soldier, for the contents.
  const { pictures, pending } = useSoldierPictures(
    preview,
    WARDROBE_SLOTS.map((slot): PictureShot => ({
      key: outfit.pieces[slot]!,
      look: { ...BARE, [slot]: outfit.pieces[slot]! },
      slot,
    })),
  )
  const deal = outfitDeal(outfit, owned)
  const rarity = WARDROBE_RARITIES[rarityOfCollection(collection)]

  return (
    <PageScreen title={outfit.name} subtitle={`${shortName(collection.name)} · ${rarity.name}`} full fill onBack={onBack}>
      <div className="outfit-page">
        <WardrobeStage canvasRef={canvas} onTurn={(angle) => preview?.turn(angle)}>
          {failed ? (
            <p className="wardrobe__note">Aperçu indisponible.</p>
          ) : (
            !preview && (
              <p className="wardrobe__note" role="status">
                Chargement de l’aperçu…
              </p>
            )
          )}
          <div className="outfit-page__buy" style={tint(rarity.color)}>
            <OutfitOffer
              outfit={outfit}
              deal={deal}
              balance={account?.balance ?? null}
              ready={account !== null}
              worn={worn}
              gift={gift}
              onBuy={gift ? onClaim : onBuy}
              onWear={onWear}
              onPieces={onPieces}
            />
          </div>
        </WardrobeStage>
        <aside className="outfit-page__panel ui-panel" style={tint(rarity.color)}>
          <h2 className="ui-section">Contenu du skin</h2>
          <ul className="outfit-page__pieces">
            {WARDROBE_SLOTS.map((slot) => {
              const piece = outfit.pieces[slot]!
              const price = piecePrice(piece)

              return (
                <li key={slot}>
                  <button type="button" className="outfit-page__piece" onClick={() => onPiece({ id: piece, slot, name: nameOfPiece(piece) })}>
                    {pictures[piece] ? (
                      <img className="outfit-page__thumb" src={pictures[piece]} alt="" />
                    ) : (
                      <span className={`outfit-page__thumb${pending.has(piece) ? " outfit-page__thumb--loading" : ""}`} />
                    )}
                    <span className="outfit-page__about">
                      <span className="outfit-page__piece-name">{nameOfPiece(piece)}</span>
                      <small className="wardrobe__piece">{SLOT_LABELS[slot] ?? slot}</small>
                    </span>
                    {canWear(piece, owned) ? <span className="outfit-page__state">Possédée</span> : <RoyPrice amount={price!} />}
                  </button>
                </li>
              )
            })}
          </ul>
        </aside>
      </div>
    </PageScreen>
  )
}
