/*
 * The price of a whole skin: what its pieces cost alone, struck through, and
 * what they cost together, with the share taken off said beside. A buy
 * button says what it costs.
 */
import { RoyIcon } from "@/ui/components/roy-icon"
import { formatNumber } from "@/ui/screens/hud-format"

export interface OutfitPriceProps {
  /** What the pieces cost alone. */
  full: number
  /** What they cost together. */
  price: number
}

export const OutfitPrice = ({ full, price }: OutfitPriceProps) => {
  const deal = full > price
  // The share shows as it falls on the pieces, whatever their rarity.
  const off = deal ? `−${Math.round((1 - price / full) * 100)}\u00a0%` : ""

  return (
    <span className="outfit__price">
      {deal && <s className="outfit__full">{formatNumber(full)}</s>}
      <b className="outfit__paid">
        <RoyIcon />
        {formatNumber(price)}
      </b>
      {deal && <span className="outfit__off">{off}</span>}
    </span>
  )
}

/** What a buy button says: "ACHETER POUR", then the amount in figures. */
export const BuyFor = ({ amount }: { amount: number }) => {
  return (
    <span className="buy-for">
      ACHETER POUR
      <span className="buy-for__amount">
        <RoyIcon />
        {formatNumber(amount)}
      </span>
    </span>
  )
}
