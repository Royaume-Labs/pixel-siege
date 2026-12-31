/*
 * The plate of a model in the shop and the wardrobe: the game draws it on
 * the canvas, turned by dragging it across, or looked at from every side.
 */
import { useRef, type PointerEvent, type ReactNode, type Ref } from "react"

/** Radians turned by each pixel dragged across the soldier. */
const DRAG_TURN = 0.012
/** Radians a pixel of drag turns a model looked at freely, around and towards the viewer. */
const FREE_YAW = 0.008
const FREE_PITCH = 0.006

export interface WardrobeStageProps {
  /** Left out where the game draws its picture elsewhere on the page. */
  canvasRef?: Ref<HTMLCanvasElement>
  /** How the drag moves the model: `turn` around the upright; `free`, towards the viewer too, and back to its rest pose when let go. */
  look?: "turn" | "free"
  /** Turns the model by an angle in radians, from where it stands. */
  onTurn?: (angle: number) => void
  /** Holds the model at `yaw` radians around the upright and `pitch` towards the viewer, from its rest pose. */
  onLook?: (yaw: number, pitch: number) => void
  /** The model let go: it comes back to its rest pose. */
  onRest?: () => void
  label?: string
  children?: ReactNode
}

export const WardrobeStage = ({
  canvasRef,
  look = "turn",
  onTurn,
  onLook,
  onRest,
  label = "Aperçu du soldat, à faire tourner en glissant",
  children,
}: WardrobeStageProps) => {
  /** Where the pointer last stood while held; null when it is not. */
  const dragged = useRef<{
    x: number
    y: number
  } | null>(null)
  const looked = useRef({ yaw: 0, pitch: 0 })

  const drag = (event: PointerEvent<HTMLCanvasElement>) => {
    const last = dragged.current

    if (!last) return

    dragged.current = { x: event.clientX, y: event.clientY }

    if (look === "turn") onTurn?.((event.clientX - last.x) * DRAG_TURN)
    else {
      looked.current = { yaw: looked.current.yaw + (event.clientX - last.x) * FREE_YAW, pitch: looked.current.pitch + (event.clientY - last.y) * FREE_PITCH }
      onLook?.(looked.current.yaw, looked.current.pitch)
    }
  }

  const release = () => {
    dragged.current = null
    if (look === "free") onRest?.()
  }

  return (
    <div className="wardrobe__stage">
      <canvas
        ref={canvasRef}
        className="wardrobe__canvas"
        aria-label={label}
        onPointerDown={(event) => {
          dragged.current = { x: event.clientX, y: event.clientY }
          looked.current = { yaw: 0, pitch: 0 }
          event.currentTarget.setPointerCapture?.(event.pointerId)
        }}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
      />
      {children}
    </div>
  )
}
