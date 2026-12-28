/*
 * Wardrobe of the soldier: a square for each part around them opens its grid
 * of pieces, and the collections offer whole outfits. A piece the player
 * does not own is tried on, and bought from there.
 */
import { useEffect, useRef, useState } from "react"
import { canWear, piecePrice, rarityOfPiece } from "@/game/data/wardrobe"
import type { WardrobeAccount, WardrobePurchase } from "@/shared/types/wardrobe"
import { Button } from "@/ui/components/button"
import { PageScreen } from "@/ui/components/page-screen"
import { PadlockIcon } from "@/ui/components/padlock-icon"
import { WardrobeCard } from "@/ui/components/wardrobe-card"
import { WardrobeOffer } from "@/ui/components/wardrobe-offer"
import { WardrobeStage } from "@/ui/components/wardrobe-stage"
import { useSoldierPictures, useSoldierPreview, type PictureShot, type SoldierPreview } from "@/ui/hooks/use-soldier-preview"
import { useLookSync } from "@/ui/hooks/use-look-sync"
import type { Look, SavedWardrobe } from "@/ui/hooks/use-wardrobe"
import { sortPieces } from "@/ui/screens/wardrobe-order"
import { shortName, SLOT_LABELS } from "@/ui/screens/wardrobe-wording"

export interface WardrobeCollection {
  id: string
  name: string
  pieces: readonly {
    id: string
    slot: string
    name: string
  }[]
  outfits: readonly {
    number: number
    name: string
    pieces: Look
  }[]
}

/** What the game offers to wear. */
export interface Wardrobe {
  slots: readonly string[]
  collections: readonly WardrobeCollection[]
  defaults: Look
  createPreview: (canvas: HTMLCanvasElement) => Promise<SoldierPreview>
}

export interface WardrobeScreenProps extends Wardrobe {
  /** `null` until the server has answered, or where nothing is sold. */
  account: WardrobeAccount | null
  /** What the player may wear: bought, free, or everything where nothing is sold. */
  owned: ReadonlySet<string>
  onBuy: (piece: string) => Promise<WardrobePurchase | "failed">
  onRefresh: () => void
  saved: SavedWardrobe
  onChange: (saved: SavedWardrobe) => void
  onBack: () => void
}

/** Where the player is: around the soldier, or in one of the grids. */
type View =
  { name: "home" } | {
    name: "slot"
    slot: string
  } | { name: "collections" } | {
    name: "outfits"
    collection: string
  }

const HOME: View = { name: "home" }

/**
 * Wardrobe of the soldier: a square for each part around them opens its grid
 * of pieces, and the collections offer whole outfits. A piece the player
 * does not own is tried on, and bought from there.
 */
export function WardrobeScreen({
  slots,
  collections,
  defaults,
  createPreview,
  account,
  owned: ownedPieces,
  onBuy,
  onRefresh,
  saved,
  onChange,
  onBack,
}: WardrobeScreenProps) {
  const [view, setView] = useState<View>(HOME)
  /** A look with pieces not owned: seen, never saved. */
  const [trial, setTrial] = useState<Look | null>(null)
  /** The piece for sale shown under the soldier. */
  const [offer, setOffer] = useState<{
    slot: string
    piece: string
  } | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  const look: Look = trial ?? { ...defaults, ...saved.look }
  const pieces = collections.flatMap((c) => c.pieces)

  useEffect(() => {
    // The casino moves the balance too.
    onRefresh()
  }, [onRefresh])

  const { preview, failed } = useSoldierPreview(createPreview, look, canvas)
  // What the player settled on goes to the server with its picture: a try-on never leaves the browser.
  useLookSync(preview, trial ? null : look)

  const opened = view.name === "outfits" ? collections.find((c) => c.id === view.collection) : undefined
  const owned = ownedPieces
  const lockedPiece = (piece: string) => !canWear(piece, owned)
  const isLocked = (worn: Look) => Object.values(worn).some((piece) => lockedPiece(piece))
  const same = (other: Look) => slots.every((slot) => other[slot] === look[slot])

  function wear(next: Look) {
    setOffer(null)

    if (isLocked(next)) return setTrial(next)

    setTrial(null)
    onChange({ ...saved, look: next })
  }

  /** The bare soldier: nothing in any slot. */
  const empty = (): Look => Object.fromEntries(slots.map((id) => [id, ""]))
  /** A piece alone on the bare soldier. */
  const alone = (slot: string, piece: string): Look => ({ ...empty(), [slot]: piece })
  const pieceShot = (slot: string, piece: string): PictureShot => ({ key: piece, look: alone(slot, piece), slot })
  const outfitShot = (collection: WardrobeCollection, outfit: WardrobeCollection["outfits"][number]): PictureShot => ({
    key: `${collection.id}:${outfit.number}`,
    look: outfit.pieces,
    slot: null,
  })

  const choices =
    view.name === "slot"
      ? sortPieces(
          pieces.filter((p) => p.slot === view.slot),
          { slot: view.slot, defaults, owned },
        )
      : []
  const shots: PictureShot[] =
    view.name === "home"
      ? slots.filter((slot) => look[slot]).map((slot) => pieceShot(slot, look[slot]!))
      : view.name === "slot"
        ? choices.map(({ id }) => pieceShot(view.slot, id))
        : view.name === "collections"
          ? collections.map((c) => outfitShot(c, c.outfits[0]!))
          : (opened?.outfits ?? []).map((o) => outfitShot(opened!, o))
  const { pictures } = useSoldierPictures(preview, shots)

  function back() {
    if (view.name === "home") return onBack()

    // What was tried on is left behind with its grid.
    setTrial(null)
    setOffer(null)
    setView(view.name === "outfits" ? { name: "collections" } : HOME)
  }

  const squares = (side: readonly string[]) => (
    <div className="wardrobe__squares">
      {side.map((slot) => (
        <WardrobeCard
          key={slot}
          label={SLOT_LABELS[slot] ?? slot}
          detail={pieces.find(({ id }) => id === look[slot])?.name}
          picture={look[slot] ? pictures[look[slot]] : undefined}
          onClick={() => setView({ name: "slot", slot })}
        />
      ))}
    </div>
  )
  const half = Math.ceil(slots.length / 2)
  const heading =
    view.name === "slot" ? (SLOT_LABELS[view.slot] ?? view.slot) : view.name === "collections" ? "Collections" : opened ? shortName(opened.name) : ""
  const bare = slots.every((slot) => !look[slot])
  const shown = offer ? pieces.find(({ id }) => id === offer.piece) : undefined
  const shownRarity = shown ? rarityOfPiece(shown.id) : null

  return (
    <PageScreen title="VESTIAIRE" subtitle={heading} full onBack={back}>
      <div className={`wardrobe wardrobe--${view.name === "home" ? "home" : "grid"}`}>
        {view.name === "home" && squares(slots.slice(0, half))}
        <WardrobeStage canvasRef={canvas} onTurn={(angle) => preview?.turn(angle)}>
          {failed && <p className="wardrobe__note">Aperçu indisponible.</p>}
          {trial && !shown && (
            <p className="wardrobe__note" role="status">
              <PadlockIcon /> Essai seulement : achetez la pièce à son emplacement, ou le skin complet à la boutique.
            </p>
          )}
          {shown && shownRarity && (
            <WardrobeOffer
              key={shown.id}
              name={shown.name}
              rarity={shownRarity}
              price={piecePrice(shown.id)!}
              balance={account?.balance ?? null}
              owned={canWear(shown.id, owned)}
              ready={account !== null}
              onBuy={() => onBuy(shown.id)}
              onWear={() => wear({ ...look, [offer!.slot]: shown.id })}
            />
          )}
          {view.name === "home" && (
            <div className="wardrobe__actions">
              <Button className="wardrobe__collections" onClick={() => setView({ name: "collections" })}>
                COLLECTIONS
              </Button>
              <Button className="wardrobe__collections" aria-label="Tout retirer" disabled={bare} onClick={() => wear(empty())}>
                TOUT RETIRER
              </Button>
            </div>
          )}
        </WardrobeStage>
        {view.name === "home" ? (
          squares(slots.slice(half))
        ) : (
          <div key={`${view.name}:${heading}`} className="wardrobe__grid">
            {view.name === "slot" && (
              <>
                <WardrobeCard label="Aucun" selected={!look[view.slot]} onClick={() => wear({ ...look, [view.slot]: "" })} />
                {choices.map(({ id, name }) => (
                  <WardrobeCard
                    key={id}
                    label={name}
                    picture={pictures[id]}
                    selected={look[view.slot] === id}
                    locked={lockedPiece(id)}
                    price={piecePrice(id)}
                    onClick={() =>
                      lockedPiece(id) ? (setTrial({ ...look, [view.slot]: id }), setOffer({ slot: view.slot, piece: id })) : wear({ ...look, [view.slot]: id })
                    }
                  />
                ))}
              </>
            )}
            {view.name === "collections" &&
              collections.map((c) => (
                <WardrobeCard
                  key={c.id}
                  label={shortName(c.name)}
                  picture={pictures[`${c.id}:${c.outfits[0]!.number}`]}
                  onClick={() => setView({ name: "outfits", collection: c.id })}
                />
              ))}
            {opened?.outfits.map((outfit) => (
              <WardrobeCard
                key={outfit.number}
                label={outfit.name}
                picture={pictures[`${opened.id}:${outfit.number}`]}
                selected={same(outfit.pieces)}
                locked={isLocked(outfit.pieces)}
                onClick={() => wear(outfit.pieces)}
              />
            ))}
          </div>
        )}
      </div>
    </PageScreen>
  )
}
