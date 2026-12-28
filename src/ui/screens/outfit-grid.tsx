/*
 * BOUTIQUE, skins personnage, complete: every outfit for sale by collection,
 * a card each with the soldier in it, what its pieces cost alone and what
 * they cost together. The pictures come collection by collection; what is
 * still to come is said.
 */
import { useRef, type CSSProperties } from 'react'
import { outfitDeal, outfitKey, SOLD_OUTFITS, WARDROBE_RARITIES, WARDROBE_SLOTS, type Outfit } from '@/game/data/wardrobe'
import { OutfitPrice } from '@/ui/components/outfit-price'
import { useSoldierPictures, useSoldierPreview, type PictureShot, type SoldierPreview } from '@/ui/hooks/use-soldier-preview'
import { useVisibleGroups } from '@/ui/hooks/use-visible-groups'
import type { Look } from '@/ui/hooks/use-wardrobe'
import type { WardrobeCollection } from '@/ui/screens/wardrobe-screen'
import { rarityOfCollection, shortName } from '@/ui/screens/wardrobe-wording'

export interface OutfitGridProps {
  collections: readonly WardrobeCollection[]
  owned: ReadonlySet<string>
  /** What the soldier wears, to say which skin is on. */
  look: Look
  /** The skins given to the player and not taken yet, as `collection:number`. */
  gifts: ReadonlySet<string>
  createPreview: (canvas: HTMLCanvasElement) => Promise<SoldierPreview>
  onOpen: (outfit: Outfit) => void
}

const tint = (color: string) => ({ '--rarity': color }) as CSSProperties

const keyOf = outfitKey

/** The outfits of the collection, those for sale only. */
const outfitsOf = (id: string) => SOLD_OUTFITS.filter((outfit) => outfit.collection === id)

/** How far the pictures of a collection are, until they are all there. */
const progress = (count: number, waiting: number) => (waiting > 0 ? `Chargement ${count - waiting} / ${count}` : `${count} skin${count > 1 ? 's' : ''}`)

export function OutfitGrid({ collections, owned, look, gifts, createPreview, onOpen }: OutfitGridProps) {
  // A canvas never shown: the pictures of the cards are taken through it.
  const canvas = useRef<HTMLCanvasElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const { preview } = useSoldierPreview(createPreview, {}, canvas)
  const groups = collections.flatMap((collection) => {
    const outfits = outfitsOf(collection.id)
    return outfits.length ? [{ collection, outfits }] : []
  })

  const visible = useVisibleGroups(list, groups.length)
  const shots: PictureShot[] = groups
    .filter(({ collection }) => visible.has(collection.id))
    .flatMap(({ outfits }) => outfits.map((outfit): PictureShot => ({ key: keyOf(outfit), look: outfit.pieces, slot: null })))

  const { pictures, pending } = useSoldierPictures(preview, shots)
  const waiting = shots.filter(({ key }) => pending.has(key)).length

  return (
    <div className="outfits" ref={list}>
      <canvas ref={canvas} className="outfits__engine" aria-hidden="true" />
      {waiting > 0 && (
        <p className="shop__loading" role="status">
          Chargement des aperçus… {shots.length - waiting} / {shots.length}
        </p>
      )}
      {groups.map(({ collection, outfits }) => {
        const rarity = WARDROBE_RARITIES[rarityOfCollection(collection)]
        const toCome = outfits.filter((outfit) => pending.has(keyOf(outfit))).length

        return (
          <section key={collection.id} className="outfits__collection" data-group={collection.id} aria-label={shortName(collection.name)}>
            <header className="outfits__head">
              <h2 className="outfits__name">{shortName(collection.name)}</h2>
              <b className="skin-shop__rarity" style={tint(rarity.color)}>
                {rarity.name}
              </b>
              <span className="outfits__count">{progress(outfits.length, toCome)}</span>
            </header>
            <div className="outfits__grid">
              {outfits.map((outfit) => {
                const deal = outfitDeal(outfit, owned)
                const complete = deal.missing.length === 0
                const worn = WARDROBE_SLOTS.every((slot) => look[slot] === outfit.pieces[slot])
                const picture = pictures[keyOf(outfit)]
                const given = gifts.has(keyOf(outfit))

                return (
                  <button key={keyOf(outfit)} type="button" className="outfit" style={tint(rarity.color)} onClick={() => onOpen(outfit)}>
                    {picture ? (
                      <img className="outfit__picture" src={picture} alt="" loading="lazy" />
                    ) : (
                      <span className="outfit__picture outfit__picture--loading" />
                    )}
                    <span className="outfit__rarity">{rarity.name}</span>
                    <span className="outfit__text">
                      <span className="outfit__name">{outfit.name}</span>
                      {given ? (
                        <span className="outfit__offered">Cadeau</span>
                      ) : complete ? (
                        <span className="outfit__owned">{worn ? 'Porté' : 'Possédé'}</span>
                      ) : (
                        <>
                          <OutfitPrice full={deal.full} price={deal.price} />
                          {deal.missing.length < WARDROBE_SLOTS.length && (
                            <span className="outfit__left">
                              {deal.missing.length} pièce{deal.missing.length > 1 ? 's' : ''} à acheter
                            </span>
                          )}
                        </>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
