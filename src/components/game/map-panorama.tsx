import { cn } from "@/lib/cn"

export interface MapPanoramaProps {
  /** The six faces of the sky of a map, in the order of the game: front, right, back, left, top, bottom. */
  faces: readonly string[]
  className?: string
}

/** The sky of a map turning slowly behind the menus: six faces in a cube seen from within, the scene the panels float above. The cube itself is `.panorama`, in `base.css`. */
export const MapPanorama = ({ faces, className }: MapPanoramaProps) => (
  <div aria-hidden className={cn("panorama", className)}>
    <div>
      {faces.map((face) => (
        <img key={face} src={face} alt="" decoding="async" />
      ))}
    </div>
  </div>
)
