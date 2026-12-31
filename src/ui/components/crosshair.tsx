/**
 * Crosshair at the screen centre: a single dot, in the colour picked in the
 * settings.
 */
export const Crosshair = () => {
  return (
    <div className="crosshair" aria-hidden="true">
      <span className="crosshair__dot" />
    </div>
  )
}
