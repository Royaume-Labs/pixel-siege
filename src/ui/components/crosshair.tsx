/**
 * Neutral crosshair at the screen centre. `spread` (0 to 1) widens the gap
 * between the four arms to show the weapon's current inaccuracy.
 *
 * @param {{ spread: number }} props
 */
export function Crosshair({ spread }: { spread: number }) {
  const clampedSpread = Math.min(Math.max(spread, 0), 1)

  return (
    <div
      className="crosshair"
      aria-hidden="true"
      style={{ '--crosshair-spread': clampedSpread }}
    >
      <span className="crosshair__arm crosshair__arm--top" />
      <span className="crosshair__arm crosshair__arm--right" />
      <span className="crosshair__arm crosshair__arm--bottom" />
      <span className="crosshair__arm crosshair__arm--left" />
      <span className="crosshair__dot" />
    </div>
  )
}
