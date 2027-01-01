import { SLOT_ORDER, bodyPicture, pictureOf } from "@/data/wardrobe"
import { cn } from "@/lib/cn"

const PICTURE = "image-rendering-pixelated absolute inset-0 size-full object-contain select-none"

export interface PiecePictureProps {
  piece: string
  kind?: "piece" | "closeup"
  className?: string
}

/** A picture of the wardrobe as the game rendered it: a piece alone, or close on the soldier. */
export const PiecePicture = ({ piece, kind = "closeup", className }: PiecePictureProps) => (
  <img
    src={pictureOf(piece, kind) ?? undefined}
    alt=""
    draggable={false}
    className={cn("image-rendering-pixelated size-full object-contain select-none", className)}
  />
)

/** A piece of the wardrobe over the soldier, where the game's own cards put it; none where the game has no picture of it. */
const Layer = ({ piece }: { piece: string }) => {
  const source = pictureOf(piece, "piece")

  return source ? <img src={source} alt="" draggable={false} className={PICTURE} /> : null
}

/** The soldier in an outfit, as the game's cards stack it: what is carried on the back behind the body, then a layer by slot. */
export const OutfitPicture = ({ pieces, className }: { pieces: Readonly<Partial<Record<string, string>>>; className?: string }) => (
  <span className={cn("relative block aspect-square overflow-hidden", className)}>
    {SLOT_ORDER.filter((slot) => slot === "back").map((slot) => {
      const piece = pieces[slot]
      if (!piece) return null
      return <Layer key={slot} piece={piece} />
    })}
    <img src={bodyPicture} alt="" draggable={false} className={PICTURE} />
    {SLOT_ORDER.map((slot) => {
      const piece = pieces[slot]
      if (!piece) return null
      return <Layer key={slot} piece={piece} />
    })}
  </span>
)
