import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Button } from '../components/button.tsx'
import { PageScreen } from '../components/page-screen.tsx'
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
  dispose: () => void
}

export interface WardrobeCollection {
  id: string
  name: string
  pieces: readonly { id: string; slot: string; name: string }[]
  outfits: readonly { number: number; name: string; pieces: Look }[]
}

/** What the game offers to wear. */
export interface Wardrobe {
  slots: readonly string[]
  collections: readonly WardrobeCollection[]
  /** Pieces that can be tried on but not equipped. */
  locked: ReadonlySet<string>
  defaults: Look
  createPreview: (canvas: HTMLCanvasElement) => Promise<SoldierPreview>
}

export interface WardrobeScreenProps extends Wardrobe {
  saved: SavedWardrobe
  onChange: (saved: SavedWardrobe) => void
  onBack: () => void
}

interface PickerProps {
  label: string
  value: string
  onStep: (by: number) => void
}

/** One line of the wardrobe: what is chosen, between two arrows. */
function Picker({ label, value, onStep }: PickerProps) {
  return (
    <li className="wardrobe__slot">
      <span className="wardrobe__label">{label}</span>
      <Button
        size="small"
        aria-label={`${label} : précédent`}
        onClick={() => onStep(-1)}
      >
        ◀
      </Button>
      <span className="wardrobe__value" aria-live="polite">
        {value}
      </span>
      <Button
        size="small"
        aria-label={`${label} : suivant`}
        onClick={() => onStep(1)}
      >
        ▶
      </Button>
    </li>
  )
}

/** Item `by` places after `current`, going round; the first one when unknown. */
function after<T>(items: readonly T[], current: T | undefined, by: number): T {
  const at = current === undefined ? -1 : items.indexOf(current)
  if (at < 0) return items[by > 0 ? 0 : items.length - 1]!
  return items[(at + by + items.length) % items.length]!
}

/** The name of a collection without its note in brackets. */
const shortName = (name: string) => name.replace(/ \(.*\)$/, '')

/**
 * Wardrobe of the soldier: a whole outfit at once, or one piece after the
 * other, mixed between the collections.
 */
export function WardrobeScreen({
  slots,
  collections,
  locked,
  defaults,
  createPreview,
  saved,
  onChange,
  onBack,
}: WardrobeScreenProps) {
  /** A look with locked pieces: seen, never saved. */
  const [trial, setTrial] = useState<Look | null>(null)
  const [chosen, setChosen] = useState<string | null>(null)
  const [preview, setPreview] = useState<SoldierPreview | null>(null)
  const [failed, setFailed] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const dragged = useRef<number | null>(null)

  const look: Look = trial ?? { ...defaults, ...saved.look }
  // Until one is picked: the collection of the upper body worn.
  const collection =
    collections.find((c) => c.id === chosen) ??
    collections.find((c) => c.pieces.some((p) => p.id === look.haut)) ??
    collections[0]
  const outfit = collection?.outfits.find((o) =>
    slots.every((slot) => o.pieces[slot] === look[slot]),
  )

  function wear(next: Look) {
    if (Object.values(next).some((piece) => locked.has(piece))) {
      return setTrial(next)
    }
    setTrial(null)
    onChange({ ...saved, look: next })
  }

  function stepCollection(by: number) {
    const next = after(collections, collection, by)
    setChosen(next.id)
    wear(next.outfits[0]!.pieces)
  }

  function stepOutfit(by: number) {
    if (!collection) return
    setChosen(collection.id)
    wear(after(collection.outfits, outfit, by).pieces)
  }

  /** Previous or next piece of a slot, through every collection and none. */
  function stepPiece(slot: string, by: number) {
    const choices = [
      '',
      ...collections.flatMap((c) =>
        c.pieces.filter((p) => p.slot === slot).map((p) => p.id),
      ),
    ]
    setChosen(collection?.id ?? null)
    wear({ ...look, [slot]: after(choices, look[slot], by) })
  }

  function nameOf(id: string | undefined) {
    const piece = collections.flatMap((c) => c.pieces).find((p) => p.id === id)
    if (!piece) return 'Aucun'
    return locked.has(piece.id) ? `🔒 ${piece.name}` : piece.name
  }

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
    preview
      ?.show(JSON.parse(shownLook) as Look)
      .catch((error: unknown) => console.warn('Cannot dress', error))
  }, [preview, shownLook])

  function drag(event: PointerEvent) {
    if (dragged.current === null) return
    preview?.turn((event.clientX - dragged.current) * DRAG_TURN)
    dragged.current = event.clientX
  }

  return (
    <PageScreen title="VESTIAIRE" subtitle="" full onBack={onBack}>
      <div className="wardrobe">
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
          {trial && (
            <p className="wardrobe__note" role="status">
              🔒 Essai seulement : non équipé.
            </p>
          )}
        </div>

        <div className="wardrobe__side">
          <ul className="wardrobe__slots wardrobe__slots--outfit">
            <Picker
              label="Collection"
              value={collection ? shortName(collection.name) : ''}
              onStep={stepCollection}
            />
            <Picker
              label="Tenue"
              value={outfit?.name ?? 'Mélange'}
              onStep={stepOutfit}
            />
          </ul>
          <ul className="wardrobe__slots">
            {slots.map((slot) => (
              <Picker
                key={slot}
                label={SLOT_LABELS[slot] ?? slot}
                value={nameOf(look[slot])}
                onStep={(by) => stepPiece(slot, by)}
              />
            ))}
          </ul>
        </div>
      </div>
    </PageScreen>
  )
}
