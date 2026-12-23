import type { CSSProperties } from 'react'

export interface CrosshairProps {
  spread: number
}

/**
 * Neutral crosshair at the screen centre. `spread` (0 to 1) widens the gap
 * between the four arms to show the weapon's current inaccuracy.
 */
export function Crosshair({ spread }: CrosshairProps) {
  const clampedSpread = Math.min(Math.max(spread, 0), 1)

  return (
    <div
      className="crosshair"
      aria-hidden="true"
      style={{ '--crosshair-spread': clampedSpread } as CSSProperties}
    >
      <span className="crosshair__arm crosshair__arm--top" />
      <span className="crosshair__arm crosshair__arm--right" />
      <span className="crosshair__arm crosshair__arm--bottom" />
      <span className="crosshair__arm crosshair__arm--left" />
      <span className="crosshair__dot" />
    </div>
  )
}
