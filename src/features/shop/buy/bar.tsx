import type { ReactNode } from "react"
import { CurrencyAmount } from "@/components/game/currency-amount"
import { Kicker } from "@/components/ui/kicker"
import { Panel } from "@/components/ui/panel"
import { cn } from "@/lib/cn"

export interface BuyBarProps {
  /** What the price is: the kicker over it. */
  label: string
  /** The price to pay; `null` when the thing is held. */
  price: number | null
  /** The price of the pieces alone, struck through when the whole is cheaper. */
  full?: number | null
  /** The action, at the right end of the bar. */
  children: ReactNode
  className?: string
}

/** The purchase of a stage, under the model: one bar the whole width, what it costs on the left, the action at its right end. */
export const BuyBar = ({ label, price, full, children, className }: BuyBarProps) => (
  <Panel variant="plate" padding="sm" className={cn("flex h-72 shrink-0 items-center gap-16 px-20", className)}>
    <div className="flex min-w-0 flex-1 flex-col gap-4">
      <Kicker className="truncate">{label}</Kicker>
      {price === null ? (
        <span className="font-display text-2xl leading-none tracking-[var(--track-tight)] text-text uppercase">Possédé</span>
      ) : (
        <span className="flex items-center gap-10">
          {full != null && full > price ? <s className="font-mono text-md text-text-faint tabular-nums">{full.toLocaleString("fr-FR")}</s> : null}
          <CurrencyAmount amount={price} />
        </span>
      )}
    </div>
    {children}
  </Panel>
)
