import { outfitHeld, outfitOf } from "@/data/wardrobe"
import { WARDROBE } from "@/data/wardrobe-catalogue"
import type { Outfit, SoldierLook } from "@/types/wardrobe"
import { Kicker } from "@/components/ui/kicker"
import { Divider } from "@/components/ui/divider"
import { OutfitCard } from "@/components/game/outfit-card"
import { RarityIndicator } from "@/components/game/rarity-indicator"
import { cn } from "@/lib/cn"

export interface CollectionListProps {
  look: SoldierLook
  /** The pieces the player holds: a skin shows whole when it has nothing left to buy. */
  owned: readonly string[]
  onWear: (outfit: Outfit) => void
  className?: string
}

/** The categories the player holds, in the order they first come, each with its collections and the skins held whole. */
export const CollectionList = ({ look, owned, onWear, className }: CollectionListProps) => {
  const held = WARDROBE.map((collection) => ({ ...collection, outfits: collection.outfits.filter((outfit) => outfitHeld(outfit, owned)) })).filter(
    (collection) => collection.outfits.length > 0,
  )
  const worn = outfitOf(look)
  const categories = [...new Set(held.map((collection) => collection.category))]
  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div className="flex shrink-0 flex-col gap-8 px-20 pt-16 pb-12">
        <Kicker>{held.length} collections possédées</Kicker>
        <h2 className="font-display text-2xl leading-none tracking-[var(--track-tight)] text-text uppercase">Collections</h2>
        <p className="text-sm text-text-dim">Un skin complet, porté d'un clic : les huit pièces d'un soldat.</p>
      </div>
      <div className="scroll-quiet flex min-h-0 flex-col gap-24 overflow-y-auto px-12 pb-16">
        {categories.map((category) => (
          <section key={category} className="flex flex-col gap-16">
            <Divider label={category} className="mr-8 ml-8" />
            {held
              .filter((collection) => collection.category === category)
              .map((collection) => (
                <div key={collection.id} className="flex flex-col gap-12">
                  <div className="flex items-center gap-12 px-8">
                    <h3 className="min-w-0 truncate font-display text-lg leading-none tracking-[var(--track-tight)] text-text uppercase">{collection.name}</h3>
                    <RarityIndicator rarity={collection.rarity} />
                    <span className="ml-auto shrink-0 font-mono text-xs text-text-faint tabular-nums">{collection.outfits.length} skins</span>
                  </div>
                  <div className="grid grid-cols-2 gap-12">
                    {collection.outfits.map((outfit) => (
                      <OutfitCard
                        key={`${collection.id}-${outfit.number}`}
                        outfit={outfit}
                        worn={worn?.number === outfit.number && worn.name === outfit.name}
                        onSelect={() => onWear(outfit)}
                      />
                    ))}
                  </div>
                </div>
              ))}
          </section>
        ))}
      </div>
    </div>
  )
}
