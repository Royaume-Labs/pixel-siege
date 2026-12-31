/*
 * The right column of the wardrobe: what the element chosen on the left has
 * to offer. For a slot, « Aucun » and the pieces the player owns, the one
 * worn outlined; for the outfit, the collections the player owns a piece of,
 * then the skins of one. A piece under the pointer is tried on the live
 * canvas over its picture; a skin keeps its picture.
 */
import { useRef } from "react"
import { canWear, ownedLook, WARDROBE_SLOTS } from "@/game/data/wardrobe"
import { bodyLayers, closeUpLayers, lookLayers } from "@/game/data/wardrobe-pictures"
import { WardrobeCard } from "@/ui/components/wardrobe-card"
import { useListHover } from "@/ui/hooks/use-list-hover"
import type { SoldierPreview } from "@/ui/hooks/use-soldier-preview"
import type { Look } from "@/ui/hooks/use-wardrobe"
import type { WardrobeCollection } from "@/ui/screens/wardrobe-screen"
import { shortName } from "@/ui/screens/wardrobe-wording"

export interface WardrobePiecesProps {
  slot: string
  /** What is worn in the slot, `''` for nothing. */
  worn: string
  /** The pieces the player owns in the slot, the default one first. */
  pieces: readonly {
    id: string
    name: string
  }[]
  createPreview: (canvas: HTMLCanvasElement) => Promise<SoldierPreview>
  onWear: (piece: string) => void
}

/** The soldier bare, every slot empty: what a piece is shown on, as its picture shows it. */
const BODY = Object.fromEntries(WARDROBE_SLOTS.map((slot) => [slot, ""]))

/** What a card shows under the pointer: framed on `slot`, the look of its picture, never a piece more. */
const showTried = (tried: ReadonlyMap<string, Look>, slot: string | null) => (preview: SoldierPreview, key: string) => {
  const shown = tried.get(key)

  if (!shown) return

  preview.focus?.(slot)
  return preview.show(shown)
}

export const WardrobePieces = ({ slot, pieces, createPreview, onWear, worn }: WardrobePiecesProps) => {
  const grid = useRef<HTMLDivElement>(null)
  // The piece alone over the body, as its files show it: never over the outfit the player wears.
  const tried = new Map(pieces.map(({ id }) => [id, { ...BODY, [slot]: id }]))
  const hover = useListHover(grid, createPreview, ".wardrobe__picture", "square", showTried(tried, slot))

  return (
    <section aria-label="Pièces">
      <div className="dressing-room__grid" ref={grid}>
        <WardrobeCard label="Aucun" layers={bodyLayers(slot)} selected={!worn} onClick={() => onWear("")} />
        {pieces.map(({ id, name }) => (
          <WardrobeCard key={id} label={name} layers={closeUpLayers(slot, id)} selected={worn === id} {...hover.watch(id)} onClick={() => onWear(id)} />
        ))}
        {/* After the cards: the canvas paints over their picture, under their names. */}
        <canvas ref={hover.canvas} className={hover.className} style={hover.style} aria-hidden="true" />
      </div>
    </section>
  )
}

/** The collections of the whole outfit, shown by the soldier's bust: no live canvas there, the cards keep their picture under the pointer. */
export interface WardrobeOutfitsProps {
  /** The slots of the wardrobe: a skin is worn whole when each has its piece. */
  slots: readonly string[]
  /** The collections the player owns a piece of. */
  collections: readonly WardrobeCollection[]
  /** The collection opened, `null` while they are listed. */
  opened: WardrobeCollection | null
  owned: ReadonlySet<string>
  look: Look
  onOpen: (collection: string) => void
  /** Puts on what the player owns of the skin, the default elsewhere. */
  onWear: (look: Look) => void
}

export const WardrobeOutfits = ({ slots, collections, opened, owned, look, onOpen, onWear }: WardrobeOutfitsProps) => {
  const owns = (piece: string) => canWear(piece, owned)
  const same = (other: Look) => slots.every((slot) => other[slot] === look[slot])
  /** The skin as the player may wear it: what it owns of it, the default elsewhere. */
  const mineOf = ({ pieces }: { pieces: Look }) => ownedLook(pieces, owned)
  /** What the player owns of a collection, a piece by slot: what its card shows. */
  const mineOfCollection = (collection: WardrobeCollection) =>
    ownedLook(Object.fromEntries(collection.pieces.filter(({ id }) => owns(id)).map(({ id, slot }) => [slot, id])), owned)
  const has = (worn: Look) => Object.values(worn).some((piece) => owns(piece))

  if (!opened) {
    return (
      <section aria-label="Ma tenue">
        <div className="dressing-room__grid">
          {collections.map((collection) => (
            <WardrobeCard
              key={collection.id}
              label={shortName(collection.name)}
              layers={lookLayers(mineOfCollection(collection))}
              picture="ui-layers--bust"
              onClick={() => onOpen(collection.id)}
            />
          ))}
        </div>
      </section>
    )
  }

  return (
    <section aria-label={shortName(opened.name)}>
      <div className="dressing-room__grid">
        {opened.outfits
          .filter(({ pieces: worn }) => has(worn))
          .map((outfit) => (
            <WardrobeCard
              key={outfit.number}
              label={outfit.name}
              layers={lookLayers(mineOf(outfit))}
              picture="ui-layers--bust"
              selected={same(outfit.pieces)}
              onClick={() => onWear(mineOf(outfit))}
            />
          ))}
      </div>
    </section>
  )
}
