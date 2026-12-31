/*
 * How many pieces the player owns, in a tag at the top right of a card: the
 * corner of the glyphs of the weapon skins. Of a skin on its card, or of a
 * whole collection on its own. Nothing is said until the server has said
 * what the player owns.
 */
import { canWear } from "@/game/data/wardrobe"
import { formatNumber } from "@/ui/screens/hud-format"

export interface OutfitHeldProps {
  /** Every piece of what the card shows. */
  pieces: readonly string[]
  /** `null` while what the player owns is unknown. */
  owned: ReadonlySet<string> | null
  /** The card is a collection, not a skin. */
  collection?: boolean
}

export const OutfitHeld = ({ pieces, owned, collection = false }: OutfitHeldProps) => {
  if (!owned || !pieces.length) return null

  const held = pieces.filter((piece) => canWear(piece, owned)).length
  const many = held !== 1
  const said = `${formatNumber(held)} pièce${many ? "s" : ""} sur ${formatNumber(pieces.length)} possédée${many ? "s" : ""}${collection ? " dans cette collection" : ""}`

  return (
    <span className="skin-card__marks">
      <b className="outfit__rarity outfit__rarity--held" role="img" aria-label={said} title={said}>
        {formatNumber(held)}/{formatNumber(pieces.length)}
      </b>
    </span>
  )
}
