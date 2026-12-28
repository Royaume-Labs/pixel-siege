/*
 * The plate of the soldier in the wardrobe: the game draws it on the canvas,
 * turned by dragging it across.
 */
import { useRef, type PointerEvent, type ReactNode, type Ref } from "react"

/** Radians turned by each pixel dragged across the soldier. */
const DRAG_TURN = 0.012

export interface WardrobeStageProps {
  canvasRef: Ref<HTMLCanvasElement>
  /** Turns the soldier by an angle in radians. */
  onTurn: (angle: number) => void
  children?: ReactNode
}

export function WardrobeStage({ canvasRef, onTurn, children }: WardrobeStageProps) {
  const dragged = useRef<number | null>(null)

  function drag(event: PointerEvent<HTMLCanvasElement>) {
    if (dragged.current === null) return

    onTurn((event.clientX - dragged.current) * DRAG_TURN)
    dragged.current = event.clientX
  }

  return (
    <div className="wardrobe__stage">
      <canvas
        ref={canvasRef}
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
      {children}
    </div>
  )
}
