import { useEffect, useState, type RefObject } from "react"
import type { Look } from "@/ui/hooks/use-wardrobe"

/** The soldier drawn by the game on the canvas it is given. */
export interface SoldierPreview {
  show: (look: Look) => Promise<void>
  turn: (angle: number) => void
  /** Frames the soldier on the piece `slot` is worn at, the back from behind, the boots from low; `null`, the whole soldier. Absent where the game frames nothing. */
  focus?: (slot: string | null) => void
  /** Picture of the soldier wearing `look`, close on the piece of `slot`; `alone`, the pieces without the soldier under them. */
  thumbnail: (look: Look, slot: string | null, wanted: () => boolean, alone?: boolean) => Promise<string>
  dispose: () => void
}

/**
 * The soldier on its canvas, dressed with `look`, framed on `focus`: the
 * game draws it, and the preview goes with the screen.
 */
export const useSoldierPreview = (
  createPreview: (canvas: HTMLCanvasElement) => Promise<SoldierPreview>,
  look: Look,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  focus: string | null = null,
) => {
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
        console.warn("Cannot show the soldier", error)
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
    if (!preview) return

    preview.focus?.(focus)
    preview.show(JSON.parse(shownLook) as Look).catch((error: unknown) => console.warn("Cannot dress", error))
  }, [preview, shownLook, focus])

  return { preview, failed }
}
