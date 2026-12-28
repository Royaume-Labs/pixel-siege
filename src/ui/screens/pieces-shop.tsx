/*
 * BOUTIQUE, skins personnage, piece by piece: every piece for sale by
 * collection on the right, the soldier wearing the one picked on the left.
 * An owned piece is put on at once; another is tried on, and bought on a
 * confirmation. The pictures come collection by collection; what is still to
 * come is said.
 */
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react"
import { canWear, piecePrice, rarityOfPiece, WARDROBE_RARITIES } from "@/game/data/wardrobe"
import type { WardrobeAccount, WardrobePurchase } from "@/shared/types/wardrobe"
import { WardrobeCard } from "@/ui/components/wardrobe-card"
import { WardrobeOffer } from "@/ui/components/wardrobe-offer"
import { WardrobeStage } from "@/ui/components/wardrobe-stage"
import { useSoldierPictures, useSoldierPreview, type PictureShot, type SoldierPreview } from "@/ui/hooks/use-soldier-preview"
import { useLookSync } from "@/ui/hooks/use-look-sync"
import { useVisibleGroups } from "@/ui/hooks/use-visible-groups"
import type { Look, SavedWardrobe } from "@/ui/hooks/use-wardrobe"
import type { PieceRef } from "@/ui/screens/outfit-page"
import { sortPieces } from "@/ui/screens/wardrobe-order"
import type { WardrobeCollection } from "@/ui/screens/wardrobe-screen"
import { rarityOfCollection, shortName, SLOT_LABELS } from "@/ui/screens/wardrobe-wording"

export interface PiecesShopProps {
  slots: readonly string[]
  /** The collections with a piece for sale. */
  collections: readonly WardrobeCollection[]
  defaults: Look
  account: WardrobeAccount | null
  owned: ReadonlySet<string>
  createPreview: (canvas: HTMLCanvasElement) => Promise<SoldierPreview>
  saved: SavedWardrobe
  onChange: (saved: SavedWardrobe) => void
  onBuy: (piece: string) => Promise<WardrobePurchase | "failed">
  /** The collection to show first, by its id. */
  focus?: string
  /** The piece to try on at once, shown in the middle of its collection. */
  picked?: PieceRef | null
}

type Piece = WardrobeCollection["pieces"][number]

const tint = (color: string) => ({ "--rarity": color }) as CSSProperties

/** How far the pictures of a collection are, until they are all there. */
const progress = (count: number, waiting: number) => (waiting > 0 ? `Chargement ${count - waiting} / ${count}` : `${count} pièces`)

export function PiecesShop({ slots, collections, defaults, account, owned, createPreview, saved, onChange, onBuy, focus, picked }: PiecesShopProps) {
  /** The piece asked from the page of a skin, if it is for sale here. */
  const asked = picked ? collections.flatMap(({ pieces }) => pieces).find(({ id }) => id === picked.id) : undefined
  /** A look with a piece not owned: seen, never saved. */
  const [trial, setTrial] = useState<Look | null>(() => (asked ? { ...defaults, ...saved.look, [asked.slot]: asked.id } : null))
  /** The piece for sale shown under the soldier: the one asked, then the one picked. */
  const [offer, setOffer] = useState<Piece | null>(asked ?? null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const look: Look = trial ?? { ...defaults, ...saved.look }

  const { preview, failed } = useSoldierPreview(createPreview, look, canvas)
  // What the player settled on goes to the server with its picture: a try-on never leaves the browser.
  useLookSync(preview, trial ? null : look)
  const visible = useVisibleGroups(list, collections.length)

  const lockedPiece = (piece: string) => !canWear(piece, owned)
  const isLocked = (worn: Look) => Object.values(worn).some((piece) => lockedPiece(piece))

  function wear(next: Look) {
    setOffer(null)

    if (isLocked(next)) return setTrial(next)

    setTrial(null)
    onChange({ ...saved, look: next })
  }

  function pick(piece: Piece) {
    const next = { ...look, [piece.slot]: piece.id }

    if (lockedPiece(piece.id)) {
      setTrial(next)
      setOffer(piece)
    } else {
      wear(next)
    }
  }

  // Shown where it was asked: the piece picked from the page of a skin, or a collection.
  useEffect(() => {
    if (picked) list.current?.querySelector(`[data-piece="${picked.id}"]`)?.scrollIntoView?.({ block: "center" })
    else if (focus) list.current?.querySelector(`[data-group="${focus}"]`)?.scrollIntoView?.({ block: "start" })
  }, [focus, picked])

  /** A piece alone on the bare soldier: what its card shows. */
  const alone = (slot: string, piece: string): Look => ({ ...Object.fromEntries(slots.map((id) => [id, ""])), [slot]: piece })
  const shown = collections.filter(({ id }) => visible.has(id))

  const { pictures, pending } = useSoldierPictures(
    preview,
    shown.flatMap(({ pieces }) => pieces.map(({ id, slot }): PictureShot => ({ key: id, look: alone(slot, id), slot }))),
  )
  const waiting = shown.reduce((sum, { pieces }) => sum + pieces.filter(({ id }) => pending.has(id)).length, 0)
  const rarity = offer ? rarityOfPiece(offer.id) : null

  return (
    <div className="shop-character">
      <WardrobeStage canvasRef={canvas} onTurn={(angle) => preview?.turn(angle)}>
        {failed ? (
          <p className="wardrobe__note">Aperçu indisponible.</p>
        ) : (
          !preview && (
            <p className="wardrobe__note" role="status">
              Chargement de l’aperçu…
            </p>
          )
        )}
        {offer && rarity && (
          <WardrobeOffer
            key={offer.id}
            name={offer.name}
            rarity={rarity}
            price={piecePrice(offer.id)!}
            balance={account?.balance ?? null}
            owned={canWear(offer.id, owned)}
            ready={account !== null}
            kicker="Boutique"
            onBuy={() => onBuy(offer.id)}
            onWear={() => wear({ ...look, [offer.slot]: offer.id })}
          />
        )}
      </WardrobeStage>
      <div className="shop-character__pieces" ref={list}>
        {waiting > 0 && (
          <p className="shop__loading" role="status">
            Chargement des aperçus… {shown.reduce((sum, { pieces }) => sum + pieces.length, 0) - waiting} /{" "}
            {shown.reduce((sum, { pieces }) => sum + pieces.length, 0)}
          </p>
        )}
        {collections.map((collection) => {
          const colour = WARDROBE_RARITIES[rarityOfCollection(collection)]
          const toCome = collection.pieces.filter(({ id }) => pending.has(id)).length

          return (
            <section key={collection.id} className="shop-pieces__collection" data-group={collection.id} aria-label={shortName(collection.name)}>
              <header className="outfits__head" style={tint(colour.color)}>
                <h2 className="outfits__name">{shortName(collection.name)}</h2>
                <b className="skin-shop__rarity">{colour.name}</b>
                <span className="outfits__count">{progress(collection.pieces.length, toCome)}</span>
              </header>
              {slots.map((slot) => {
                const ofSlot = sortPieces(
                  collection.pieces.filter((piece) => piece.slot === slot),
                  { slot, defaults, owned },
                )

                return (
                  ofSlot.length > 0 && (
                    <Fragment key={slot}>
                      <h3 className="ui-section">{SLOT_LABELS[slot] ?? slot}</h3>
                      <div className="shop-character__grid">
                        {ofSlot.map((piece) => {
                          const worn = look[slot] === piece.id

                          return (
                            <WardrobeCard
                              key={piece.id}
                              data-piece={piece.id}
                              label={piece.name}
                              detail={worn ? "Portée" : "Possédée"}
                              picture={pictures[piece.id]}
                              loading={pending.has(piece.id)}
                              selected={worn}
                              locked={lockedPiece(piece.id)}
                              price={piecePrice(piece.id)}
                              onClick={() => pick(piece)}
                            />
                          )
                        })}
                      </div>
                    </Fragment>
                  )
                )
              })}
            </section>
          )
        })}
      </div>
    </div>
  )
}
