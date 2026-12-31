/*
 * What makes a weapon skin more than a colour: it moves, or it shines.
 * Said in a badge on its page, in a glyph on its card.
 */

export interface SkinBadgesProps {
  anim?: boolean
  glow?: boolean
}

/** A play triangle, for a skin that moves. */
const PLAY = "M3 1.5l7 4.5-7 4.5z"
/** A sparkle, for a skin that shines. */
const SPARK = "M5 0h2v4h4v2H7v6H5V6H1V4h4z"

const EFFECTS = [
  { effect: "anim", label: "ANIMÉ", title: "Skin animé", path: PLAY },
  { effect: "glow", label: "LUMINEUX", title: "Skin lumineux", path: SPARK },
] as const

const ofSkin = (skin: SkinBadgesProps) => EFFECTS.filter(({ effect }) => (effect === "anim" ? skin.anim : skin.glow))

export const SkinBadges = (skin: SkinBadgesProps) => {
  return (
    <>
      {ofSkin(skin).map(({ effect, label, title, path }) => (
        <span key={effect} className={`skin-shop__badge skin-shop__badge--${effect}`} title={title}>
          <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
            <path fill="currentColor" fillRule="evenodd" d={path} />
          </svg>
          {label}
        </span>
      ))}
    </>
  )
}

/** The same, as glyphs at the corner of a picture: nothing to read, the name said to whom it is said. */
export const SkinMarks = (skin: SkinBadgesProps) => {
  return (
    <span className="skin-card__marks">
      {ofSkin(skin).map(({ effect, title, path }) => (
        <span key={effect} className={`skin-card__mark skin-card__mark--${effect}`} role="img" aria-label={title} title={title}>
          <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
            <path fill="currentColor" fillRule="evenodd" d={path} />
          </svg>
        </span>
      ))}
    </span>
  )
}
