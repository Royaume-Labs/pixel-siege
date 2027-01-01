import { PixelIcon } from "@/components/icons/pixel-icon"
import { RoyIcon } from "@/components/game/roy-icon"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/cn"

export interface CurrencyAmountProps {
  amount: number
  kind?: "roy" | "xp"
  size?: "sm" | "md" | "lg"
  sign?: boolean
  className?: string
}

const SIZES = { sm: "text-xs", md: "text-md", lg: "text-lg" }

/** A sum in the money of the kingdom: the crown before the figure, the figure in monospace. */
export const CurrencyAmount = ({ amount, kind = "roy", size = "md", sign = false, className }: CurrencyAmountProps) => (
  <span className={cn("inline-flex items-center gap-6 font-mono text-text tabular-nums", SIZES[size], className)}>
    {kind === "roy" ? <RoyIcon /> : <PixelIcon name="bolt" className="text-roy-bright" />}
    {sign && amount > 0 ? "+" : ""}
    {formatNumber(amount)}
    <span className="font-pixel text-2xs tracking-[var(--track)] text-text-faint">{kind.toUpperCase()}</span>
  </span>
)
