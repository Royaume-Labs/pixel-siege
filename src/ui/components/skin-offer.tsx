/*
 * The purchase of a weapon skin, in one zone under its picture: its
 * price, the two clicks it takes to buy it, or the way to put it on
 * once owned. Never offered when the balance cannot pay it.
 */

import type { CSSProperties } from "react"
import type { SkinPurchase } from "@/shared/types/skins"
import { Button } from "@/ui/components/button"
import { ConfirmDialog } from "@/ui/components/confirm-dialog"
import { BuyFor, OutfitPrice } from "@/ui/components/outfit-price"
import { PurchaseAnnouncement } from "@/ui/components/purchase-announcement"
import { formatNumber } from "@/ui/screens/hud-format"
import { usePurchase } from "@/ui/hooks/use-purchase"

export interface SkinOfferProps {
  name: string
  /** Where the skin goes: every weapon, or one. */
  scope: string
  rarity: {
    name: string
    color: string
  }
  price: number
  /** `null` while the balance cannot be read: the server then decides. */
  balance: number | null
  owned: boolean
  /** Nothing is bought before the server has said what the player owns. */
  ready: boolean
  worn: boolean
  onBuy: () => Promise<SkinPurchase | "failed">
  onWear: () => void
}

const tint = (color: string) => ({ "--rarity": color }) as CSSProperties

export const SkinOffer = ({ name, scope, rarity, price, balance, owned, ready, worn, onBuy, onWear }: SkinOfferProps) => {
  const { asking, buying, note, bought, ask, cancel, confirm, dismiss } = usePurchase(onBuy)
  const short = balance !== null && balance < price

  return (
    <div className="outfit__deal" style={tint(rarity.color)}>
      <p className="outfit__deal-line">
        <span className="outfit__deal-label">Prix</span>
        <OutfitPrice full={price} price={price} />
      </p>
      <Button variant="primary" disabled={!ready || buying || worn || short} onClick={() => (owned ? onWear() : ask())}>
        {worn ? "ÉQUIPÉ" : owned ? "ÉQUIPER" : <BuyFor amount={price} />}
      </Button>
      <p className="wardrobe__note" role="status">
        {note}
        {short && !owned && "Pas assez de ROY."}
      </p>
      {asking && (
        <ConfirmDialog
          title="Acheter ce skin ?"
          message={`${name} (${scope}) : ${formatNumber(price)} ROY`}
          confirmLabel="ACHETER"
          onConfirm={() => void confirm()}
          onCancel={cancel}
        />
      )}
      {bought > 0 && <PurchaseAnnouncement key={bought} kicker="Boutique" title="Achat réussi" detail={name} onDone={dismiss} />}
    </div>
  )
}
