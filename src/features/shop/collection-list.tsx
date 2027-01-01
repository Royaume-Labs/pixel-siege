import { useMemo } from "react"
import { outfitHeld } from "@/data/wardrobe"
import { WARDROBE } from "@/data/wardrobe-catalogue"
import type { WardrobeCollection } from "@/types/wardrobe"
import { Divider } from "@/components/ui/divider"
import { RarityIndicator } from "@/components/game/rarity-indicator"
import { cn } from "@/lib/cn"

export interface CollectionListProps {
  /** The pieces the player holds, to count the skins whole in each collection. */
  owned: readonly string[]
  selected: string
  onSelect: (collection: WardrobeCollection) => void
  className?: string
}

const ROW =
  "px-block flex w-full flex-col gap-6 px-16 py-10 text-left transition-colors px-notch [--px-fill:var(--color-bg-raised)] [--px-line:var(--color-line)] hover:[--px-fill:var(--color-bg-hover)] hover:[--px-line:var(--color-steel-bright)] aria-pressed:[--px-fill:var(--color-bg-overlay)] aria-pressed:[--px-line:var(--color-siege)]"

/** Every collection of the wardrobe by category, with how many of its skins the player holds whole. */
export const CollectionList = ({ owned, selected, onSelect, className }: CollectionListProps) => {
  const categories = useMemo(
    () =>
      [...new Set(WARDROBE.map((collection) => collection.category))].map((category) => ({
        category,
        collections: WARDROBE.filter((collection) => collection.category === category).map((collection) => ({
          ...collection,
          held: collection.outfits.filter((outfit) => outfitHeld(outfit, owned)).length,
        })),
      })),
    [owned],
  )

  return (
    <ul className={cn("scroll-quiet flex min-h-0 flex-col gap-20 overflow-y-auto pb-12", className)}>
      {categories.map(({ category, collections }) => (
        <li key={category} className="flex flex-col gap-12">
          <Divider label={category} className="mr-8 ml-8" />
          <ul className="flex flex-col gap-6">
            {collections.map((collection) => (
              <li key={collection.id}>
                <button type="button" onClick={() => onSelect(collection)} aria-pressed={selected === collection.id} className={ROW}>
                  <span className="flex w-full items-center justify-between gap-12">
                    <span className="truncate font-semibold text-text">{collection.name}</span>
                    <span className="shrink-0 font-mono text-xs text-text-faint tabular-nums">
                      {collection.held} / {collection.outfits.length}
                    </span>
                  </span>
                  <RarityIndicator rarity={collection.rarity} className="text-2xs" />
                </button>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  )
}
