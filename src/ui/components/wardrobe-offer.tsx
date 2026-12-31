/*
 * The page of a piece for sale: what it is, and the two clicks it takes to
 * buy it. Never in one click, as the skin shop; never offered when the
 * balance cannot pay it.
 */
import type { CSSProperties } from "react"
import { WARDROBE_RARITIES, type WardrobeRarity } from "@/game/data/wardrobe"
import type { WardrobePurchase } from "@/shared/types/wardrobe"
import { formatNumber } from "@/ui/screens/hud-format"
import { Button } from "@/ui/components/button"
import { ConfirmDialog } from "@/ui/components/confirm-dialog"
import { BuyFor } from "@/ui/components/outfit-price"
import { PurchaseAnnouncement } from "@/ui/components/purchase-announcement"
import { RoyIcon } from "@/ui/components/roy-icon"
import { usePurchase } from "@/ui/hooks/use-purchase"

export interface WardrobeOfferProps {
  name: string
  rarity: WardrobeRarity
  price: number
  /** `null` while the balance cannot be read: the server then decides. */
  balance: number | null
  owned: boolean
  /** Nothing is bought before the server has said what the player owns. */
  ready: boolean
  /** The line over the announcement of the purchase: where it comes from. */
  kicker?: string
  onBuy: () => Promise<WardrobePurchase | "failed">
  onWear: () => void
}

const tint = (color: string) => ({ "--rarity": color }) as CSSProperties

/** The coin and the amount: how the shop writes a price. */
export const RoyPrice = ({ amount, unit }: { amount: number; unit?: string }) => {
  return (
    <span className="wardrobe__price">
      <RoyIcon />
      {formatNumber(amount)}
      {unit}
    </span>
  )
}

export const WardrobeOffer = ({ name, rarity, price, balance, owned, ready, kicker = "Vestiaire", onBuy, onWear }: WardrobeOfferProps) => {
  const { asking, buying, note, bought, ask, cancel, confirm, dismiss } = usePurchase(onBuy)
  const { name: label, color } = WARDROBE_RARITIES[rarity]
  const short = balance !== null && balance < price

  return (
    <div className="wardrobe__offer" style={tint(color)}>
      <p className="wardrobe__line wardrobe__name">{name}</p>
      <p className="wardrobe__line">
        <b className="wardrobe__rarity">{label}</b>
      </p>
      <Button variant="primary" disabled={!ready || buying || short} onClick={() => (owned ? onWear() : ask())}>
        {owned ? "ÉQUIPER" : <BuyFor amount={price} />}
      </Button>
      <p className="wardrobe__note" role="status">
        {note}
        {short && !owned && "Pas assez de ROY."}
      </p>
      {asking && (
        <ConfirmDialog
          title="Acheter cette pièce ?"
          message={
            <>
              {name} ({label}) : <RoyPrice amount={price} unit=" ROY" />
            </>
          }
          confirmLabel="ACHETER"
          onConfirm={() => void confirm()}
          onCancel={cancel}
        />
      )}
      {bought > 0 && <PurchaseAnnouncement key={bought} kicker={kicker} title="Achat réussi" detail={name} onDone={dismiss} />}
    </div>
  )
}
