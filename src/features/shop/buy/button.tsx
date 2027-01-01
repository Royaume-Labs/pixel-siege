import { RoyIcon } from "@/components/game/roy-icon"
import { Button } from "@/components/ui/button"
import { short } from "@/engine/server/balance"
import { formatNumber } from "@/lib/format"

export interface BuyButtonProps {
  /** What the button says while the thing is to buy: « Acheter », « Ouvrir ». */
  label: string
  price: number
  /** The thing is held: the button equips or wears it instead, and says it is worn. */
  held?: { action: string; worn: string; wornAlready: boolean; onUse: () => void }
  /** The ROY the player has, `null` while they cannot be read and the server decides: not enough, and the button says so instead of the price. */
  roy: number | null
  /** `lg` on the tiles of the crates, `md` under a stage. */
  size?: "md" | "lg"
  disabled?: boolean
  onClick: () => void
  className?: string
}

/** The action of a shop: what it costs under its name, the coin of the kingdom before the figure; held, it equips; too dear, it says so. */
export const BuyButton = ({ label, price, held, roy, size = "lg", disabled = false, onClick, className }: BuyButtonProps) => {
  if (held) {
    return (
      <Button
        variant="primary"
        size={size}
        icon={held.wornAlready ? "check" : undefined}
        disabled={held.wornAlready}
        onClick={held.onUse}
        className={className}
      >
        {held.wornAlready ? held.worn : held.action}
      </Button>
    )
  }
  const shortOf = short(roy, price)
  return (
    <Button variant="primary" size={size} disabled={disabled || shortOf} onClick={onClick} className={className}>
      {shortOf ? (
        "Pas assez de ROY"
      ) : (
        <span className="inline-flex items-center gap-8">
          {label}
          <span className="inline-flex items-center gap-6">
            <RoyIcon className="size-[calc(20*var(--ui-unit))]" />
            {formatNumber(price)}
          </span>
        </span>
      )}
    </Button>
  )
}
