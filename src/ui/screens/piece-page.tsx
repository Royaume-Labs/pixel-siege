/*
 * BOUTIQUE, skins personnage: the page of one piece of a skin. The soldier
 * wears it on the left, the purchase of the piece under it; Escape goes back
 * to the page of the skin.
 */
import { useRef, type CSSProperties } from "react"
import { piecePrice, rarityOfPiece, WARDROBE_RARITIES } from "@/game/data/wardrobe"
import type { WardrobeAccount, WardrobePurchase } from "@/shared/types/wardrobe"
import { PageScreen } from "@/ui/components/page-screen"
import { PreviewState } from "@/ui/components/preview-state"
import { WardrobeOffer } from "@/ui/components/wardrobe-offer"
import { WardrobeStage } from "@/ui/components/wardrobe-stage"
import { useSoldierPreview, type SoldierPreview } from "@/ui/hooks/use-soldier-preview"
import type { Look, SavedWardrobe } from "@/ui/hooks/use-wardrobe"
import type { PieceRef } from "@/ui/screens/outfit-page"
import { SLOT_LABELS } from "@/ui/screens/wardrobe-wording"

export interface PiecePageProps {
  piece: PieceRef
  /** The skin the piece is of, said above, and the way back. */
  skin: string
  owned: ReadonlySet<string>
  account: WardrobeAccount | null
  createPreview: (canvas: HTMLCanvasElement) => Promise<SoldierPreview>
  defaults: Look
  saved: SavedWardrobe
  onChange: (saved: SavedWardrobe) => void
  onBuy: (piece: string) => Promise<WardrobePurchase | "failed">
  onBack: () => void
}

const tint = (color: string) => ({ "--rarity": color }) as CSSProperties

export const PiecePage = ({ piece, skin, owned, account, createPreview, defaults, saved, onChange, onBuy, onBack }: PiecePageProps) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const worn: Look = { ...defaults, ...saved.look }
  // The piece on the soldier as it would be worn: seen, never saved.
  const { preview, failed } = useSoldierPreview(createPreview, { ...worn, [piece.slot]: piece.id }, canvas)
  const kind = rarityOfPiece(piece.id) ?? "common"
  const rarity = WARDROBE_RARITIES[kind]

  return (
    <PageScreen title={piece.name} subtitle={`${SLOT_LABELS[piece.slot] ?? piece.slot} · ${skin}`} full fill onBack={onBack}>
      <div className="outfit-page">
        <WardrobeStage canvasRef={canvas} onTurn={(angle) => preview?.turn(angle)}>
          <PreviewState state={failed ? "failed" : preview ? "ready" : "loading"} />
          <div className="outfit-page__buy" style={tint(rarity.color)}>
            <WardrobeOffer
              name={piece.name}
              rarity={kind}
              price={piecePrice(piece.id)!}
              balance={account?.balance ?? null}
              owned={owned.has(piece.id)}
              ready={account !== null}
              kicker="Boutique"
              onBuy={() => onBuy(piece.id)}
              onWear={() =>
                onChange({
                  ...saved,
                  look: { ...worn, [piece.slot]: piece.id },
                })
              }
            />
          </div>
        </WardrobeStage>
      </div>
    </PageScreen>
  )
}
