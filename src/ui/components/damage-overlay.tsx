/** Share of health under which the player is warned. */
export const LOW_HEALTH = 0.3

export interface DamageOverlayProps {
  /** Hits taken in the run: each new one flashes the edges. */
  hurt: number
  health: { current: number; max: number }
}

/** Red edges of the screen when hit, and the warning of a low health. */
export function DamageOverlay({ hurt, health }: DamageOverlayProps) {
  const low = health.current > 0 && health.current <= health.max * LOW_HEALTH
  return (
    <>
      {hurt > 0 && (
        <div key={hurt} className="damage-flash" aria-hidden="true" />
      )}
      {low && (
        <>
          <div className="damage-low" aria-hidden="true" />
          <p className="hud__warning" role="alert">
            ATTENTION : VIE FAIBLE
          </p>
        </>
      )}
    </>
  )
}
