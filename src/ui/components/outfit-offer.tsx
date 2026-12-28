/*
 * The purchase of a whole skin, in one zone: its price alone and together,
 * the two clicks it takes to buy every piece still missing, the way to its
 * pieces one by one, or to put it on once owned. Never offered when the
 * balance cannot pay it. A skin given is taken there too, in one click.
 */
import type { Outfit } from "@/game/data/wardrobe"
import type { WardrobePurchase } from "@/shared/types/wardrobe"
import { formatNumber } from "@/ui/screens/hud-format"
import { Button } from "@/ui/components/button"
import { ConfirmDialog } from "@/ui/components/confirm-dialog"
import { BuyFor, OutfitPrice } from "@/ui/components/outfit-price"
import { PurchaseAnnouncement } from "@/ui/components/purchase-announcement"
import { usePurchase } from "@/ui/hooks/use-purchase"

export interface OutfitOfferProps {
  outfit: Outfit
  /** Pieces still to buy, with their price alone and together. */
  deal: {
    missing: readonly string[]
    full: number
    price: number
  }
  /** `null` while the balance cannot be read: the server then decides. */
  balance: number | null
  /** Nothing is bought before the server has said what the player owns. */
  ready: boolean
  worn: boolean
  /** The skin was given to the player: there is a gift to take, nothing to pay. */
  gift?: boolean
  onBuy: () => Promise<WardrobePurchase | "failed">
  onWear: () => void
  /** Leaves for the pieces of every collection, to buy them one by one. */
  onPieces?: () => void
}

export function OutfitOffer({ outfit, deal, balance, ready, worn, gift = false, onBuy, onWear, onPieces }: OutfitOfferProps) {
  const { asking, buying, note, bought, taken, ask, cancel, confirm, dismiss } = usePurchase(onBuy)
  const { missing, full, price } = deal
  const owned = missing.length === 0
  const short = !gift && balance !== null && balance < price

  return (
    <div className="outfit__deal">
      {gift ? (
        <p className="outfit__deal-line">
          <span className="outfit__deal-label">Cadeau</span>
          <b className="outfit__given">Ce skin vous est offert</b>
        </p>
      ) : (
        <p className="outfit__deal-line">
          <span className="outfit__deal-label">Skin complet</span>
          <OutfitPrice full={full} price={price} />
        </p>
      )}
      <Button variant="primary" disabled={!ready || buying || worn || short} onClick={() => (gift ? confirm() : owned ? onWear() : ask())}>
        {gift ? "ACCEPTER LE CADEAU" : worn ? "PORTÉ" : owned ? "ÉQUIPER" : <BuyFor amount={price} />}
      </Button>
      {onPieces && !owned && !gift && (
        <Button size="small" onClick={onPieces}>
          ACHETER SES PIÈCES SÉPARÉMENT
        </Button>
      )}
      <p className="wardrobe__note" role="status">
        {note}
        {short && !owned && "Pas assez de ROY."}
      </p>
      {asking && (
        <ConfirmDialog
          title="Acheter ce skin ?"
          message={`${outfit.name} : ${formatNumber(price)} ROY${full > price ? ` au lieu de ${formatNumber(full)}` : ""}`}
          confirmLabel="ACHETER"
          onConfirm={() => void confirm()}
          onCancel={cancel}
        />
      )}
      {bought > 0 && (
        <PurchaseAnnouncement
          key={bought}
          kicker={taken === "claimed" ? "Cadeau" : "Boutique"}
          title={taken === "claimed" ? "Cadeau reçu" : "Achat réussi"}
          detail={outfit.name}
          onDone={dismiss}
        />
      )}
    </div>
  )
}
