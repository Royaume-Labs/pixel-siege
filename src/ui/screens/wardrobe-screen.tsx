import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Tabs } from '@base-ui/react/tabs'
import { Button } from '../components/button.tsx'
import { CardButton } from '../components/card-button.tsx'
import { PageScreen } from '../components/page-screen.tsx'
import type { Look, SavedWardrobe } from '../hooks/use-wardrobe.ts'

const PART_LABELS: Readonly<Record<string, string>> = {
  helmet: 'Casque',
  goggles: 'Lunettes',
  mask: 'Cagoule',
  face: 'Visage',
  top: 'Haut',
  vest: 'Gilet',
  patches: 'Écussons',
  gloves: 'Gants',
  belt: 'Ceinture',
  holster: 'Étui',
  legs: 'Pantalon',
  knees: 'Genouillères',
  boots: 'Bottes',
}

const COLLECTION_LABELS: Readonly<Record<string, string>> = {
  origin: 'Origine',
  'french-army': 'Armée française',
  'us-army': 'Armée américaine',
  special: 'Spéciaux',
}

const SKIN_LABELS: Readonly<Record<string, string>> = {
  'kingdom-soldier': 'Soldat du royaume',
}

const OPTION_LABELS: Readonly<Record<string, string>> = {
  base: 'De base',
  none: 'Sans',
}

const MAX_PRESETS = 6
/** Radians turned by each pixel dragged across the soldier. */
const DRAG_TURN = 0.012

/** The soldier drawn by the game on the canvas it is given. */
export interface SoldierPreview {
  show: (look: Look, partId: string | null) => void
  turn: (angle: number) => void
  thumbnail: (look: Look, partId: string | null) => string
  dispose: () => void
}

/** What the game offers to wear. */
export interface Wardrobe {
  parts: readonly { id: string; removable: boolean }[]
  collections: readonly string[]
  skins: readonly { id: string; collection: string; look: Look }[]
  createPreview: (canvas: HTMLCanvasElement) => Promise<SoldierPreview>
}

export interface WardrobeScreenProps extends Wardrobe {
  saved: SavedWardrobe
  onChange: (saved: SavedWardrobe) => void
  onBack: () => void
}

function sameLook(a: Look, b: Look) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  return [...keys].every((key) => (a[key] ?? 'base') === (b[key] ?? 'base'))
}

/**
 * Wardrobe of the soldier: change it part by part and keep the result as
 * presets, or put on a ready-made skin of a collection.
 */
export function WardrobeScreen({
  parts,
  collections,
  skins,
  createPreview,
  saved,
  onChange,
  onBack,
}: WardrobeScreenProps) {
  const [mode, setMode] = useState('custom')
  const [partId, setPartId] = useState(parts[0]?.id ?? '')
  const [collection, setCollection] = useState(collections[0] ?? '')
  const [preview, setPreview] = useState<SoldierPreview | null>(null)
  const [failed, setFailed] = useState(false)
  const [pictures, setPictures] = useState<Record<string, string>>({})
  const canvas = useRef<HTMLCanvasElement>(null)
  const dragged = useRef<number | null>(null)
  const { look, presets } = saved

  const part = parts.find(({ id }) => id === partId)
  const options = part?.removable ? ['base', 'none'] : ['base']
  const shelf = skins.filter((skin) => skin.collection === collection)
  const focus = mode === 'custom' ? partId : null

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

  // Cards are pictured first: it draws over the large view, shown again after.
  useEffect(() => {
    if (!preview) return
    const taken: Record<string, string> = {}
    if (mode === 'custom') {
      for (const option of part?.removable ? ['base', 'none'] : ['base']) {
        taken[`${partId}:${option}`] = preview.thumbnail(
          { ...look, [partId]: option },
          partId,
        )
      }
    } else {
      for (const skin of skins) {
        taken[skin.id] = preview.thumbnail(skin.look, null)
      }
    }
    setPictures(taken)
    preview.show(look, focus)
  }, [preview, mode, partId, part, look, skins, focus])

  const wear = (next: Look) => onChange({ presets, look: next })

  function drag(event: PointerEvent) {
    if (dragged.current === null) return
    preview?.turn((event.clientX - dragged.current) * DRAG_TURN)
    dragged.current = event.clientX
  }

  return (
    <PageScreen
      title="VESTIAIRE"
      subtitle="Composez votre soldat"
      full
      onBack={onBack}
    >
      <Tabs.Root value={mode} onValueChange={(value) => setMode(String(value))}>
        <Tabs.List className="wardrobe__modes">
          <Tabs.Tab value="custom" className="wardrobe__mode ui-panel">
            MON SOLDAT
          </Tabs.Tab>
          <Tabs.Tab value="skins" className="wardrobe__mode ui-panel">
            SKINS
          </Tabs.Tab>
        </Tabs.List>
      </Tabs.Root>
      <div className="wardrobe">
        <div
          className={`wardrobe__row wardrobe__row--${mode}`}
          role="group"
          aria-label={mode === 'custom' ? 'Partie' : 'Collection'}
        >
          {mode === 'custom'
            ? parts.map(({ id }) => (
                <Button
                  key={id}
                  size="small"
                  aria-pressed={id === partId}
                  onClick={() => setPartId(id)}
                >
                  {PART_LABELS[id] ?? id}
                </Button>
              ))
            : collections.map((id) => (
                <Button
                  key={id}
                  size="small"
                  aria-pressed={id === collection}
                  onClick={() => setCollection(id)}
                >
                  {COLLECTION_LABELS[id] ?? id}
                </Button>
              ))}
        </div>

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
          <div className="wardrobe__turn">
            <Button size="small" onClick={() => preview?.turn(-Math.PI / 4)}>
              ◀ TOURNER
            </Button>
            <Button size="small" onClick={() => preview?.turn(Math.PI / 4)}>
              TOURNER ▶
            </Button>
          </div>
        </div>

        <div className="wardrobe__side">
          {mode === 'custom' ? (
            <>
              <div className="wardrobe__items">
                {options.map((option) => (
                  <CardButton
                    key={option}
                    className="ui-card wardrobe__item"
                    title={<img src={pictures[`${partId}:${option}`]} alt="" />}
                    description={OPTION_LABELS[option] ?? option}
                    aria-pressed={(look[partId] ?? 'base') === option}
                    onClick={() => wear({ ...look, [partId]: option })}
                  />
                ))}
              </div>
              <p className="wardrobe__note">
                D’autres modèles arrivent bientôt.
              </p>
              <h2 className="wardrobe__heading">Mes presets</h2>
              <ul className="wardrobe__presets">
                {presets.map((preset, index) => (
                  <li key={preset.name}>
                    <Button
                      size="small"
                      aria-pressed={sameLook(preset.look, look)}
                      onClick={() => wear(preset.look)}
                    >
                      {preset.name}
                    </Button>
                    <Button
                      size="small"
                      aria-label={`Supprimer ${preset.name}`}
                      onClick={() =>
                        onChange({
                          look,
                          presets: presets.filter((_, at) => at !== index),
                        })
                      }
                    >
                      ✕
                    </Button>
                  </li>
                ))}
              </ul>
              <Button
                size="small"
                disabled={presets.length >= MAX_PRESETS}
                onClick={() => {
                  let number = 1
                  while (presets.some((p) => p.name === `Preset ${number}`)) {
                    number += 1
                  }
                  onChange({
                    look,
                    presets: [...presets, { name: `Preset ${number}`, look }],
                  })
                }}
              >
                ENREGISTRER
              </Button>
              <Button size="small" onClick={() => wear({})}>
                SOLDAT DE BASE
              </Button>
            </>
          ) : shelf.length > 0 ? (
            <div className="wardrobe__items">
              {shelf.map((skin) => (
                <CardButton
                  key={skin.id}
                  className="ui-card wardrobe__item"
                  title={<img src={pictures[skin.id]} alt="" />}
                  description={SKIN_LABELS[skin.id] ?? skin.id}
                  aria-pressed={sameLook(skin.look, look)}
                  onClick={() => wear(skin.look)}
                />
              ))}
            </div>
          ) : (
            <p className="wardrobe__note">
              Aucun skin dans cette collection pour le moment.
            </p>
          )}
        </div>
      </div>
    </PageScreen>
  )
}
