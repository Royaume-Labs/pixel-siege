/*
 * BOUTIQUE, skins personnage, complete: every outfit for sale by collection,
 * a card each with the soldier in layers, what its pieces cost alone and
 * what they cost together. The card shows one picture, at rest as under the
 * pointer: the living soldier is on the page of the skin.
 */
import type { CSSProperties } from "react"
import { outfitDeal, outfitKey, SOLD_OUTFITS, WARDROBE_RARITIES, WARDROBE_SLOTS, type Outfit } from "@/game/data/wardrobe"
import { lookLayers } from "@/game/data/wardrobe-pictures"
import { OutfitHeld } from "@/ui/components/outfit-held"
import { OutfitPrice } from "@/ui/components/outfit-price"
import { PictureLayers } from "@/ui/components/picture-layers"
import { ShopGroup } from "@/ui/components/shop-group"
import type { Look } from "@/ui/hooks/use-wardrobe"
import type { WardrobeCollection } from "@/ui/screens/wardrobe-screen"
import { rarityOfCollection, shortName } from "@/ui/screens/wardrobe-wording"

export interface OutfitGridProps {
  collections: readonly WardrobeCollection[]
  /** The pieces the player may wear; `null` until the server has said so. */
  owned: ReadonlySet<string> | null
  /** What the soldier wears, to say which skin is on. */
  look: Look
  /** The skins given to the player and not taken yet, as `collection:number`. */
  gifts: ReadonlySet<string>
  onOpen: (outfit: Outfit) => void
}

const keyOf = outfitKey

/** The outfits of the collection, those for sale only. */
const outfitsOf = (id: string) => SOLD_OUTFITS.filter((outfit) => outfit.collection === id)

export const OutfitGrid = ({ collections, owned, look, gifts, onOpen }: OutfitGridProps) => {
  const groups = collections.flatMap((collection) => {
    const outfits = outfitsOf(collection.id)
    return outfits.length ? [{ collection, outfits }] : []
  })

  return (
    <div className="outfits">
      {groups.map(({ collection, outfits }) => {
        const rarity = WARDROBE_RARITIES[rarityOfCollection(collection)]

        return (
          <ShopGroup
            key={collection.id}
            id={collection.id}
            className="outfits__collection"
            label={shortName(collection.name)}
            name={shortName(collection.name)}
            tag={rarity}
            count={`${outfits.length} skin${outfits.length > 1 ? "s" : ""}`}
          >
            <div className="outfits__grid">
              {outfits.map((outfit) => {
                const deal = outfitDeal(outfit, owned ?? new Set())
                const complete = deal.missing.length === 0
                const worn = WARDROBE_SLOTS.every((slot) => look[slot] === outfit.pieces[slot])
                const given = gifts.has(keyOf(outfit))

                return (
                  <button
                    key={keyOf(outfit)}
                    type="button"
                    className="outfit outfit--soldier"
                    style={{ "--rarity": rarity.color } as CSSProperties}
                    onClick={() => onOpen(outfit)}
                  >
                    <PictureLayers layers={lookLayers(outfit.pieces)} className="outfit__picture" />
                    <span className="outfit__rarity">{rarity.name}</span>
                    <OutfitHeld pieces={WARDROBE_SLOTS.map((slot) => outfit.pieces[slot]!)} owned={owned} />
                    <span className="outfit__text">
                      <span className="outfit__name">{outfit.name}</span>
                      {given ? (
                        <span className="outfit__offered">Cadeau</span>
                      ) : complete ? (
                        <span className="outfit__owned">{worn ? "Porté" : "Possédé"}</span>
                      ) : (
                        <OutfitPrice full={deal.full} price={deal.price} />
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          </ShopGroup>
        )
      })}
    </div>
  )
}
