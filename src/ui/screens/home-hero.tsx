import { useEffect, useRef, useState } from "react"
import type { Look } from "@/ui/hooks/use-wardrobe"

/** The soldier of the home screen, drawn and animated by the game on a canvas. */
export interface HeroPreview {
  show: (look: Look) => Promise<void>
  dispose: () => void
}

export interface HomeHeroProps {
  /** Absent in tests, or when the game has no models to draw. */
  createPreview?: (canvas: HTMLCanvasElement) => Promise<HeroPreview>
  look: Look
}

/** The player's soldier, dressed as they chose, walking on the home screen. */
export function HomeHero({ createPreview, look }: HomeHeroProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const preview = useRef<HeroPreview | null>(null)
  const currentLook = useRef(look)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    currentLook.current = look
  }, [look])

  useEffect(() => {
    if (!createPreview) return undefined

    let left = false
    let created: HeroPreview | null = null

    createPreview(canvas.current!)
      .then((value) => {
        if (left) {
          value.dispose()
          return
        }

        created = value
        preview.current = value
        return value.show(currentLook.current)
      })
      .catch((error: unknown) => {
        console.warn("Cannot show the soldier", error)
        if (!left) setFailed(true)
      })

    return () => {
      left = true
      created?.dispose()
      preview.current = null
    }
  }, [createPreview])

  const shown = JSON.stringify(look)

  useEffect(() => {
    preview.current?.show(JSON.parse(shown) as Look).catch((error: unknown) => console.warn("Cannot dress the soldier", error))
  }, [shown])

  return (
    <figure className="home-screen__hero" aria-label="Votre soldat">
      {createPreview && <canvas ref={canvas} className="home-screen__canvas" role="img" aria-label="Votre soldat, équipé selon votre choix" />}
      {failed && <p className="home-screen__hero-error">Aperçu du soldat indisponible.</p>}
      <figcaption className="home-screen__hero-tag">Votre opérateur</figcaption>
    </figure>
  )
}
