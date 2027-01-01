import { cn } from "@/lib/cn"

export interface RoyIconProps {
  className?: string
  title?: string
}

/** The coin of the kingdom as the game draws it: a pixel crown struck in gold. */
export const RoyIcon = ({ className, title }: RoyIconProps) => (
  <img
    src="/brand/roy.png"
    alt={title ?? ""}
    draggable={false}
    className={cn("image-rendering-pixelated size-[calc(16*var(--ui-unit))] shrink-0 select-none", className)}
  />
)
