import type { ReactNode } from "react"
import { collectionOfOutfit } from "@/data/wardrobe"
import type { Outfit } from "@/types/wardrobe"
import { Badge } from "@/components/ui/badge"
import { OutfitPicture } from "@/components/game/wardrobe-pictures"
import { RarityIndicator } from "@/components/game/rarity-indicator"
import { cn } from "@/lib/cn"

export interface OutfitCardProps {
  outfit: Outfit
  worn: boolean
  onSelect: () => void
  /** The pointer came over the card, or left it: the boutique tries the skin on the soldier meanwhile. */
  onTry?: () => void
  onLeave?: () => void
  /** What the picture says of the skin in place of « Porté »: held, a gift, nothing. */
  badge?: ReactNode
  /** A line under the name: a price in the boutique, nothing in the vestiaire. */
  footer?: ReactNode
  className?: string
}

/** A whole skin as a card: the soldier in it, its name, its rarity, whether it is worn. */
export const OutfitCard = ({ outfit, worn, onSelect, onTry, onLeave, badge, footer, className }: OutfitCardProps) => {
  const collection = collectionOfOutfit(outfit)
  return (
    <button
      type="button"
      onClick={onSelect}
      onMouseEnter={onTry}
      onMouseLeave={onLeave}
      onFocus={onTry}
      onBlur={onLeave}
      aria-pressed={worn}
      className={cn(
        "group px-block flex flex-col gap-10 p-12 text-left transition-colors px-texture-dither [--px-fill:var(--color-bg-raised)] [--px-line:var(--color-line)] px-notch hover:[--px-fill:var(--color-bg-overlay)] hover:[--px-line:var(--color-steel)] aria-pressed:[--px-fill:var(--color-bg-overlay)] aria-pressed:[--px-line:var(--color-siege)]",
        className,
      )}
    >
      <span className="px-block relative block aspect-square overflow-hidden bg-bg [--px-border:1px] [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] px-notch">
        <OutfitPicture pieces={outfit.pieces} className="absolute inset-8" />
        {badge !== undefined ? (
          badge
        ) : worn ? (
          <Badge tone="siege" className="absolute top-8 left-8">
            Porté
          </Badge>
        ) : null}
      </span>
      <span className="flex flex-col gap-6">
        <span className="truncate font-display text-lg leading-none tracking-[var(--track-tight)] text-text uppercase">{outfit.name}</span>
        {collection ? <RarityIndicator rarity={collection.rarity} /> : null}
        {footer}
      </span>
    </button>
  )
}
