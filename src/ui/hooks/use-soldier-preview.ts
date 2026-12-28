import { useEffect, useState, type RefObject } from 'react'
import type { Look } from '@/ui/hooks/use-wardrobe'

/** The soldier drawn by the game on the canvas it is given. */
export interface SoldierPreview {
  show: (look: Look) => Promise<void>
  turn: (angle: number) => void
  /** Picture of the soldier wearing `look`, close on the piece of `slot`. */
  thumbnail: (look: Look, slot: string | null, wanted: () => boolean) => Promise<string>
  dispose: () => void
}

/**
 * The soldier on its canvas, dressed with `look`: the game draws it, and the
 * preview goes with the screen.
 */
export function useSoldierPreview(
  createPreview: (canvas: HTMLCanvasElement) => Promise<SoldierPreview>,
  look: Look,
  canvasRef: RefObject<HTMLCanvasElement | null>,
) {
  const [preview, setPreview] = useState<SoldierPreview | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let created: SoldierPreview | null = null
    let left = false
    createPreview(canvasRef.current!)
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
  }, [createPreview, canvasRef])

  // As text: the same pieces in another order of keys are the same look.
  const shownLook = JSON.stringify(look)
  useEffect(() => {
    preview?.show(JSON.parse(shownLook) as Look).catch((error: unknown) => console.warn('Cannot dress', error))
  }, [preview, shownLook])

  return { preview, failed }
}

/** A picture asked of the soldier: what it wears, and the slot pictured close. */
export interface PictureShot {
  key: string
  look: Look
  slot: string | null
}

/**
 * Pictures of the cards on screen, taken one after the other in the order
 * asked, so a collection is finished before the next begins. What is still
 * to come is said by `pending`, for the page to show that it loads.
 */
export function useSoldierPictures(preview: SoldierPreview | null, shots: readonly PictureShot[]) {
  const [pictures, setPictures] = useState<Record<string, string>>({})
  /** Every picture asked so far that the game has answered, with or without a picture. */
  const [answered, setAnswered] = useState<ReadonlySet<string>>(new Set())
  const list = JSON.stringify(shots)

  useEffect(() => {
    if (!preview) return

    let left = false

    for (const { key, look, slot } of JSON.parse(list) as PictureShot[]) {
      preview
        .thumbnail(look, slot, () => !left)
        .then((picture) => {
          if (left) return

          if (picture) setPictures((all) => ({ ...all, [key]: picture }))
        })
        .catch((error: unknown) => console.warn('Cannot picture', error))
        .finally(() => {
          if (!left) setAnswered((all) => new Set(all).add(key))
        })
    }

    return () => {
      left = true
    }
  }, [preview, list])

  return {
    pictures,
    pending: new Set(shots.filter(({ key }) => !answered.has(key)).map(({ key }) => key)),
  }
}
