import type { SkinDefinition } from "@/types/shop"
import { Badge } from "@/components/ui/badge"
import { CurrencyAmount } from "@/components/game/currency-amount"
import { RarityIndicator } from "@/components/game/rarity-indicator"
import { SkinBadges } from "@/components/game/skin/badges"
import { cn } from "@/lib/cn"

export interface SkinCardProps {
  skin: SkinDefinition
  /** The icon of the skin, as the game drew it on its weapon. */
  picture: string
  price: number
  owned: boolean
  equipped: boolean
  selected: boolean
  onSelect: () => void
  className?: string
}

/** A skin on sale as a card: the weapon in it, its name, its rarity, what it does, what it costs or that it is held. */
export const SkinCard = ({ skin, picture, price, owned, equipped, selected, onSelect, className }: SkinCardProps) => (
  <button
    type="button"
    onClick={onSelect}
    aria-pressed={selected}
    className={cn(
      "px-block flex flex-col gap-10 p-12 text-left transition-colors [--px-fill:var(--color-bg-raised)] [--px-line:var(--color-line)] px-notch hover:[--px-fill:var(--color-bg-overlay)] hover:[--px-line:var(--color-steel)] aria-pressed:[--px-fill:var(--color-bg-overlay)] aria-pressed:[--px-line:var(--color-siege)]",
      className,
    )}
  >
    <span className="px-block relative block aspect-[320/147] bg-bg [--px-border:1px] [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] px-notch">
      <img
        src={picture}
        alt=""
        draggable={false}
        loading="lazy"
        className="image-rendering-pixelated absolute inset-8 size-[calc(100%-16*var(--ui-unit))] object-contain select-none"
      />
      {equipped ? (
        <Badge tone="siege" className="absolute top-8 left-8">
          Équipé
        </Badge>
      ) : owned ? (
        <Badge className="absolute top-8 left-8">Possédé</Badge>
      ) : null}
    </span>
    <span className="flex flex-col gap-6">
      <span className="truncate font-display text-lg leading-none tracking-[var(--track-tight)] text-text uppercase">{skin.name}</span>
      <span className="flex items-center justify-between gap-8">
        <RarityIndicator rarity={skin.rarity} />
        <SkinBadges skin={skin} compact />
      </span>
      {owned ? null : <CurrencyAmount amount={price} size="sm" />}
    </span>
  </button>
)
