import { PixelIcon } from "@/components/icons/pixel-icon"
import { cn } from "@/lib/cn"

export interface ModePreviewProps {
  /** The pictures shown, side by side when there are several: a map, or the maps of a mode. */
  pictures: readonly string[]
  /** What is shown, for whoever cannot see it; also what the place says while a map has no picture. */
  name: string
  className?: string
}

/** The picture of a map of the game, cut to the pixel corner; the maps of a mode side by side when it draws among several. Until a map has its picture, its place says so. */
export const ModePreview = ({ pictures, name, className }: ModePreviewProps) => (
  <div
    role={pictures.length ? "img" : undefined}
    aria-label={pictures.length ? name : undefined}
    className={cn("px-block flex items-stretch [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] px-notch", className)}
  >
    {pictures.length ? (
      pictures.map((picture) => <img key={picture} src={picture} alt="" loading="lazy" decoding="async" className="h-full min-w-0 flex-1 object-cover" />)
    ) : (
      <div className="flex w-full flex-col items-center justify-center gap-8 bg-dither px-12 py-16">
        <PixelIcon name="map" className="size-[calc(36*var(--ui-unit))] text-text-faint" />
        <span className="text-center font-pixel text-2xs leading-snug tracking-[var(--track)] text-text-faint uppercase">Aperçu à venir · {name}</span>
      </div>
    )}
  </div>
)
