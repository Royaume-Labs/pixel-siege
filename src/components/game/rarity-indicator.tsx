import { RARITIES } from "@/data/wardrobe"
import { SKIN_RARITIES } from "@/data/shop/skins"
import type { SkinRarity } from "@/types/shop"
import type { WardrobeRarity } from "@/types/wardrobe"
import { cn } from "@/lib/cn"

export interface RarityIndicatorProps {
  rarity: WardrobeRarity | SkinRarity
  className?: string
}

const COLOURS: Record<WardrobeRarity | SkinRarity, string> = {
  common: "text-rarity-common",
  rare: "text-rarity-rare",
  epic: "text-rarity-epic",
  legendary: "text-rarity-legendary",
  exclusive: "text-rarity-exclusive",
}

const LABELS = { ...RARITIES, ...SKIN_RARITIES }

/** The rarity of a thing as the game says it: a trait of its colour, its name beside. */
export const RarityIndicator = ({ rarity, className }: RarityIndicatorProps) => (
  <span
    className={cn(
      "inline-flex items-center gap-6 font-pixel text-2xs leading-none tracking-[var(--track)] whitespace-nowrap uppercase",
      COLOURS[rarity],
      className,
    )}
  >
    <span aria-hidden className="h-[3px] w-16 bg-current" />
    {LABELS[rarity].label}
  </span>
)
