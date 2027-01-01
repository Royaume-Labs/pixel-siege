import type { ReactNode } from "react"
import { Kicker } from "@/components/ui/kicker"
import { cn } from "@/lib/cn"

export interface ShopTileProps {
  /** What the way in sells, counted: the title says its name. */
  kicker: string
  title: string
  subtitle: ReactNode
  onOpen: () => void
  /** The stage of the way in: a model of the game, turning while looked at. */
  children: ReactNode
  className?: string
}

/** A way into a shop: what it sells turning above its name, the whole of it one button. */
export const ShopTile = ({ kicker, title, subtitle, onOpen, children, className }: ShopTileProps) => (
  <button
    type="button"
    onClick={onOpen}
    className={cn(
      "px-block flex min-h-0 flex-col overflow-hidden text-left px-focus transition-colors [--px-fill:var(--color-bg-raised)] [--px-line:var(--color-line)] px-notch hover:[--px-fill:var(--color-bg-overlay)] hover:[--px-line:var(--color-siege)]",
      className,
    )}
  >
    <span className="relative block min-h-0 flex-1">{children}</span>
    <span className="flex shrink-0 flex-col gap-8 px-24 py-16">
      <Kicker tone="siege">{kicker}</Kicker>
      <span className="truncate font-display text-3xl leading-none tracking-[var(--track-tight)] text-text uppercase">{title}</span>
      <span className="truncate text-md text-text-dim">{subtitle}</span>
    </span>
  </button>
)
