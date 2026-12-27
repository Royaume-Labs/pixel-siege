import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { canWear, piecePrice, rarityOfPiece } from '../../game/data/wardrobe.ts'
import type { WardrobeAccount, WardrobePurchase } from '../../shared/types/wardrobe.ts'
import { Button } from '../components/button.tsx'
import { CardButton } from '../components/card-button.tsx'
import { PageScreen } from '../components/page-screen.tsx'
import { PadlockIcon } from '../components/padlock-icon.tsx'
import { RoyIcon } from '../components/roy-icon.tsx'
import { WardrobeOffer } from '../components/wardrobe-offer.tsx'
import { formatNumber } from './hud-format.ts'
import { sortPieces } from './wardrobe-order.ts'
import type { Look, SavedWardrobe } from '../hooks/use-wardrobe.ts'

const SLOT_LABELS: Readonly<Record<string, string>> = {
  casque: 'Casque',
  visage: 'Visage',
  haut: 'Haut',
  pantalon: 'Pantalon',
  gants: 'Gants',
  bottes: 'Bottes',
  dos: 'Dos',
  ecusson: 'Écusson',
}

/** Radians turned by each pixel dragged across the soldier. */
const DRAG_TURN = 0.012

/** The soldier drawn by the game on the canvas it is given. */
export interface SoldierPreview {
  show: (look: Look) => Promise<void>
  turn: (angle: number) => void
  /** Picture of the soldier wearing `look`, close on the piece of `slot`. */
  thumbnail: (look: Look, slot: string | null, wanted: () => boolean) => Promise<string>
  dispose: () => void
}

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
  onBuy: (piece: string) => Promise<WardrobePurchase | 'failed'>
  onRefresh: () => void
  saved: SavedWardrobe
  onChange: (saved: SavedWardrobe) => void
  onBack: () => void
}

interface CardProps {
  label: string
  /** The piece worn, under the name of its slot. */
  detail?: string
  picture?: string
  selected?: boolean
  /** Greyed, with a padlock; `price` is then the one to pay. */
  locked?: boolean
  price?: number | null
  onClick: () => void
}

/** A square of the wardrobe: a picture and its name. */
function Card({ label, detail, picture, selected, locked, price, onClick }: CardProps) {
  return (
    <CardButton
      className={`ui-card wardrobe__card${locked ? ' wardrobe__card--locked' : ''}`}
      title={picture ? <img src={picture} alt="" /> : <span className="wardrobe__blank" />}
      description={
        locked ? (
          <>
            <PadlockIcon />
            {label}
            {price != null && (
              <>
                <RoyIcon />
                {formatNumber(price)}
              </>
            )}
          </>
        ) : (
          <>
            {label}
            {detail && <small className="wardrobe__piece">{detail}</small>}
          </>
        )
      }
      aria-pressed={selected}
      onClick={onClick}
    />
  )
}

interface Shot {
  key: string
  look: Look
  slot: string | null
}

/** Pictures of the cards on screen, taken one after the other. */
function usePictures(preview: SoldierPreview | null, shots: readonly Shot[]) {
  const [pictures, setPictures] = useState<Record<string, string>>({})
  const list = JSON.stringify(shots)

  useEffect(() => {
    if (!preview) return

    let left = false

    for (const { key, look, slot } of JSON.parse(list) as Shot[]) {
      preview
        .thumbnail(look, slot, () => !left)
        .then((picture) => {
          if (picture) setPictures((all) => ({ ...all, [key]: picture }))
        })
        .catch((error: unknown) => console.warn('Cannot picture', error))
    }

    return () => {
      left = true
    }
  }, [preview, list])

  return pictures
}

/** The name of a collection without its note in brackets. */
const shortName = (name: string) => name.replace(/ \(.*\)$/, '')

/** Where the player is: around the soldier, or in one of the grids. */
type View =
  { name: 'home' } | {
    name: 'slot'
    slot: string
  } | { name: 'collections' } | {
    name: 'outfits'
    collection: string
  }

const HOME: View = { name: 'home' }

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
  const [preview, setPreview] = useState<SoldierPreview | null>(null)
  const [failed, setFailed] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const dragged = useRef<number | null>(null)

  const look: Look = trial ?? { ...defaults, ...saved.look }
  const pieces = collections.flatMap((c) => c.pieces)

  useEffect(() => {
    // The casino moves the balance too.
    onRefresh()
  }, [onRefresh])

  const opened = view.name === 'outfits' ? collections.find((c) => c.id === view.collection) : undefined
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
  const empty = (): Look => Object.fromEntries(slots.map((id) => [id, '']))
  /** A piece alone on the bare soldier. */
  const alone = (slot: string, piece: string): Look => ({ ...empty(), [slot]: piece })
  const pieceShot = (slot: string, piece: string): Shot => ({ key: piece, look: alone(slot, piece), slot })
  const outfitShot = (collection: WardrobeCollection, outfit: WardrobeCollection['outfits'][number]): Shot => ({
    key: `${collection.id}:${outfit.number}`,
    look: outfit.pieces,
    slot: null,
  })

  const choices =
    view.name === 'slot'
      ? sortPieces(
          pieces.filter((p) => p.slot === view.slot),
          { slot: view.slot, defaults, owned },
        )
      : []
  const shots: Shot[] =
    view.name === 'home'
      ? slots.filter((slot) => look[slot]).map((slot) => pieceShot(slot, look[slot]!))
      : view.name === 'slot'
        ? choices.map(({ id }) => pieceShot(view.slot, id))
        : view.name === 'collections'
          ? collections.map((c) => outfitShot(c, c.outfits[0]!))
          : (opened?.outfits ?? []).map((o) => outfitShot(opened!, o))
  const pictures = usePictures(preview, shots)

  useEffect(() => {
    let created: SoldierPreview | null = null
    let left = false
    createPreview(canvas.current!)
      .then((value) => {
        if (left) return value.dispose()

        created = value
        setPreview(value)
      })
      .catch((error: unknown) => {
        console.warn('Cannot show the soldier', error)
        setFailed(true)
      })
    return () => {
      left = true
      created?.dispose()
      setPreview(null)
    }
  }, [createPreview])

  const shownLook = JSON.stringify(look)
  useEffect(() => {
    preview?.show(JSON.parse(shownLook) as Look).catch((error: unknown) => console.warn('Cannot dress', error))
  }, [preview, shownLook])

  function drag(event: PointerEvent) {
    if (dragged.current === null) return

    preview?.turn((event.clientX - dragged.current) * DRAG_TURN)
    dragged.current = event.clientX
  }

  function back() {
    if (view.name === 'home') return onBack()

    // What was tried on is left behind with its grid.
    setTrial(null)
    setOffer(null)
    setView(view.name === 'outfits' ? { name: 'collections' } : HOME)
  }

  const squares = (side: readonly string[]) => (
    <div className="wardrobe__squares">
      {side.map((slot) => (
        <Card
          key={slot}
          label={SLOT_LABELS[slot] ?? slot}
          detail={pieces.find(({ id }) => id === look[slot])?.name}
          picture={look[slot] ? pictures[look[slot]] : undefined}
          onClick={() => setView({ name: 'slot', slot })}
        />
      ))}
    </div>
  )
  const half = Math.ceil(slots.length / 2)
  const heading =
    view.name === 'slot' ? (SLOT_LABELS[view.slot] ?? view.slot) : view.name === 'collections' ? 'Collections' : opened ? shortName(opened.name) : ''
  const bare = slots.every((slot) => !look[slot])
  const shown = offer ? pieces.find(({ id }) => id === offer.piece) : undefined
  const shownRarity = shown ? rarityOfPiece(shown.id) : null

  return (
    <PageScreen title="VESTIAIRE" subtitle={heading} full onBack={back}>
      <div className={`wardrobe wardrobe--${view.name === 'home' ? 'home' : 'grid'}`}>
        {view.name === 'home' && squares(slots.slice(0, half))}
        <div className="wardrobe__stage">
          <canvas
            ref={canvas}
            className="wardrobe__canvas"
            aria-label="Aperçu du soldat, à faire tourner en glissant"
            onPointerDown={(event) => {
              dragged.current = event.clientX
              event.currentTarget.setPointerCapture?.(event.pointerId)
            }}
            onPointerMove={drag}
            onPointerUp={() => (dragged.current = null)}
            onPointerCancel={() => (dragged.current = null)}
          />
          {failed && <p className="wardrobe__note">Aperçu indisponible.</p>}
          {trial && !shown && (
            <p className="wardrobe__note" role="status">
              <PadlockIcon /> Essai seulement : achetez ses pièces une à une, dans leur emplacement.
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
          {view.name === 'home' && (
            <div className="wardrobe__actions">
              <Button className="wardrobe__collections" onClick={() => setView({ name: 'collections' })}>
                COLLECTIONS
              </Button>
              <Button className="wardrobe__collections" aria-label="Tout retirer" disabled={bare} onClick={() => wear(empty())}>
                TOUT RETIRER
              </Button>
            </div>
          )}
        </div>
        {view.name === 'home' ? (
          squares(slots.slice(half))
        ) : (
          <div key={`${view.name}:${heading}`} className="wardrobe__grid">
            {view.name === 'slot' && (
              <>
                <Card label="Aucun" selected={!look[view.slot]} onClick={() => wear({ ...look, [view.slot]: '' })} />
                {choices.map(({ id, name }) => (
                  <Card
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
            {view.name === 'collections' &&
              collections.map((c) => (
                <Card
                  key={c.id}
                  label={shortName(c.name)}
                  picture={pictures[`${c.id}:${c.outfits[0]!.number}`]}
                  onClick={() => setView({ name: 'outfits', collection: c.id })}
                />
              ))}
            {opened?.outfits.map((outfit) => (
              <Card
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
