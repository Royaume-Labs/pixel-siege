import type { SkinRarity } from "@/types/shop"
import type { SoldierLook } from "@/types/wardrobe"
import { OutfitPicture } from "@/components/game/wardrobe-pictures"
import { TONE_COLOUR } from "@/components/ui/tone"
import { cn } from "@/lib/cn"

export interface LootCardProps {
  name: string
  kind: string
  rarity: SkinRarity
  picture?: string
  /** A piece of the wardrobe: drawn in layers over the bare soldier. */
  layers?: SoldierLook
  /** The ring stopped on it: what the crate gave. */
  landed?: boolean
  className?: string
}

/** An item of a crate as a card: its picture whole over its name, framed in the colour of its rarity, red once won. Sized by who shows it; the picture takes what the height leaves. */
export const LootCard = ({ name, kind, rarity, picture, layers, landed = false, className }: LootCardProps) => (
  <div
    className={cn(
      "px-block flex shrink-0 flex-col gap-8 p-12 text-center [--px-fill:var(--color-bg-raised)] px-notch",
      landed && "[--px-fill:var(--color-bg-overlay)] [--px-shadow:var(--px-lift)]",
      className ?? "h-[calc(184*var(--ui-unit))] w-[calc(140*var(--ui-unit))]",
    )}
    style={{ "--px-line": landed ? "var(--color-siege)" : `var(${TONE_COLOUR[rarity]})` } as React.CSSProperties}
  >
    <span className="relative block min-h-0 w-full flex-1 overflow-hidden bg-bg">
      {layers ? (
        <OutfitPicture pieces={layers} className="absolute inset-0" />
      ) : picture ? (
        <img
          src={picture}
          alt=""
          draggable={false}
          loading="lazy"
          className="image-rendering-pixelated absolute inset-0 size-full object-contain select-none"
        />
      ) : null}
    </span>
    <span className="w-full truncate text-md leading-tight font-semibold text-text">{name}</span>
    <span className="w-full truncate font-mono text-2xs leading-tight text-text-faint">{kind}</span>
  </div>
)
