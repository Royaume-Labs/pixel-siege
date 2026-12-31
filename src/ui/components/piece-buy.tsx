/*
 * The purchase of one piece from the contents of a skin: the two clicks it
 * takes to buy it, never offered when the balance cannot pay it.
 */
import type { WardrobePurchase } from "@/shared/types/wardrobe"
import { Button } from "@/ui/components/button"
import { ConfirmDialog } from "@/ui/components/confirm-dialog"
import { BuyFor } from "@/ui/components/outfit-price"
import { PurchaseAnnouncement } from "@/ui/components/purchase-announcement"
import { RoyPrice } from "@/ui/components/wardrobe-offer"
import { usePurchase } from "@/ui/hooks/use-purchase"

export interface PieceBuyProps {
  name: string
  price: number
  /** `null` while the balance cannot be read: the server then decides. */
  balance: number | null
  /** Nothing is bought before the server has said what the player owns. */
  ready: boolean
  onBuy: () => Promise<WardrobePurchase | "failed">
}

export const PieceBuy = ({ name, price, balance, ready, onBuy }: PieceBuyProps) => {
  const { asking, buying, note, bought, ask, cancel, confirm, dismiss } = usePurchase(onBuy)
  const short = balance !== null && balance < price

  return (
    <div className="piece-buy">
      <Button size="small" disabled={!ready || buying || short} onClick={ask}>
        <BuyFor amount={price} />
      </Button>
      {(note || short) && (
        <p className="wardrobe__note" role="status">
          {note}
          {short && "Pas assez de ROY."}
        </p>
      )}
      {asking && (
        <ConfirmDialog
          title="Acheter cette pièce ?"
          message={
            <>
              {name} : <RoyPrice amount={price} unit=" ROY" />
            </>
          }
          confirmLabel="ACHETER"
          onConfirm={() => void confirm()}
          onCancel={cancel}
        />
      )}
      {bought > 0 && <PurchaseAnnouncement key={bought} kicker="Boutique" title="Achat réussi" detail={name} onDone={dismiss} />}
    </div>
  )
}
