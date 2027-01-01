import { SLOT_ORDER } from "@/data/wardrobe"
import { cn } from "@/lib/cn"

export interface PiecePictureProps {
  piece: string
  kind?: "piece" | "closeup"
  className?: string
}

/** A picture of the wardrobe as the game rendered it: a piece alone, or close on the soldier. */
export const PiecePicture = ({ piece, kind = "closeup", className }: PiecePictureProps) => (
  <img
    src={`/assets/pictures/wardrobe/${kind}-${piece}.png`}
    alt=""
    draggable={false}
    className={cn("image-rendering-pixelated size-full object-contain select-none", className)}
  />
)

/** The soldier in an outfit, as the game's cards stack it: what is carried on the back behind the body, then a layer by slot. */
export const OutfitPicture = ({ pieces, className }: { pieces: Readonly<Partial<Record<string, string>>>; className?: string }) => (
  <span className={cn("relative block aspect-square overflow-hidden", className)}>
    {SLOT_ORDER.filter((slot) => slot === "back").map((slot) => {
      const piece = pieces[slot]
      if (!piece) return null
      return (
        <img
          key={slot}
          src={`/assets/pictures/wardrobe/piece-${piece}.png`}
          alt=""
          draggable={false}
          className="image-rendering-pixelated absolute inset-0 size-full object-contain select-none"
        />
      )
    })}
    <img
      src="/assets/pictures/wardrobe/body.png"
      alt=""
      draggable={false}
      className="image-rendering-pixelated absolute inset-0 size-full object-contain select-none"
    />
    {SLOT_ORDER.map((slot) => {
      const piece = pieces[slot]
      if (!piece) return null
      return (
        <img
          key={slot}
          src={`/assets/pictures/wardrobe/piece-${piece}.png`}
          alt=""
          draggable={false}
          className="image-rendering-pixelated absolute inset-0 size-full object-contain select-none"
        />
      )
    })}
  </span>
)
