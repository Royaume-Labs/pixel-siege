/*
 * BOUTIQUE, skins personnage: the page of one skin. The soldier wears it on
 * the left, the purchase of the whole under it; what it holds on the right,
 * each piece a way to its own page, and its purchase for the ones still to buy.
 */
import { useRef, type CSSProperties } from "react"
import { canWear, nameOfPiece, outfitDeal, piecePrice, WARDROBE_RARITIES, WARDROBE_SLOTS, type Outfit } from "@/game/data/wardrobe"
import { pieceLayers } from "@/game/data/wardrobe-pictures"
import type { WardrobeAccount, WardrobePurchase } from "@/shared/types/wardrobe"
import { OutfitOffer } from "@/ui/components/outfit-offer"
import { PageScreen } from "@/ui/components/page-screen"
import { PieceBuy } from "@/ui/components/piece-buy"
import { PictureLayers } from "@/ui/components/picture-layers"
import { PreviewState } from "@/ui/components/preview-state"
import { WardrobeStage } from "@/ui/components/wardrobe-stage"
import { useSoldierPreview, type SoldierPreview } from "@/ui/hooks/use-soldier-preview"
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
  /** Buys one piece of the skin alone, from its contents. */
  onBuyPiece: (piece: string) => Promise<WardrobePurchase | "failed">
  onClaim: () => Promise<WardrobePurchase | "failed">
  onWear: () => void
  /** Opens the page of a piece, to see it on the soldier. */
  onPiece: (piece: PieceRef) => void
  onBack: () => void
}

const tint = (color: string) => ({ "--rarity": color }) as CSSProperties

export const OutfitPage = ({
  outfit,
  collection,
  owned,
  account,
  createPreview,
  worn,
  gift,
  onBuy,
  onBuyPiece,
  onClaim,
  onWear,
  onPiece,
  onBack,
}: OutfitPageProps) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { preview, failed } = useSoldierPreview(createPreview, outfit.pieces, canvas)
  const deal = outfitDeal(outfit, owned)
  const rarity = WARDROBE_RARITIES[rarityOfCollection(collection)]

  return (
    <PageScreen title={outfit.name} subtitle={`${shortName(collection.name)} · ${rarity.name}`} full fill onBack={onBack}>
      <div className="outfit-page">
        <WardrobeStage canvasRef={canvas} onTurn={(angle) => preview?.turn(angle)}>
          <PreviewState state={failed ? "failed" : preview ? "ready" : "loading"} />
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
            />
          </div>
        </WardrobeStage>
        <aside className="outfit-page__panel ui-panel" style={tint(rarity.color)}>
          <h2 className="ui-section">Contenu du skin</h2>
          <ul className="outfit-page__pieces">
            {WARDROBE_SLOTS.map((slot) => {
              const piece = outfit.pieces[slot]!
              const name = nameOfPiece(piece)
              const had = canWear(piece, owned)

              return (
                <li key={slot} className="outfit-page__row" data-piece={piece}>
                  <button type="button" className="outfit-page__piece" onClick={() => onPiece({ id: piece, slot, name })}>
                    <PictureLayers layers={pieceLayers(piece)} className="outfit-page__thumb ui-layers--small" />
                    <span className="outfit-page__about">
                      <span className="outfit-page__piece-name">{name}</span>
                      <small className="wardrobe__piece">{SLOT_LABELS[slot] ?? slot}</small>
                    </span>
                  </button>
                  {had ? (
                    <span className="outfit-page__state">Possédée</span>
                  ) : (
                    <PieceBuy
                      name={name}
                      price={piecePrice(piece)!}
                      balance={account?.balance ?? null}
                      ready={account !== null}
                      onBuy={() => onBuyPiece(piece)}
                    />
                  )}
                </li>
              )
            })}
          </ul>
        </aside>
      </div>
    </PageScreen>
  )
}
