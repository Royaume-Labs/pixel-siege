import { formatNumber } from '../screens/hud-format.ts'

export interface HealthBarProps {
  health: {
    current: number
    max: number
  }
  /** Shield points: the thin steel bar over the health, lost first. */
  guard: number
}

/**
 * The health as a wide bar with its figure, and the shield as a thin bar of
 * its own above, while there is one.
 */
export function HealthBar({ health, guard }: HealthBarProps) {
  const scale = Math.max(health.max, health.current, guard, 1)

  return (
    <div className="health-bar">
      <span className="health-bar__text hud-figure">{formatNumber(health.current)}</span>
      <div className="health-bar__bars">
        {guard > 0 && <span className="health-bar__guard" style={{ width: `${(guard / scale) * 100}%` }} />}
        <div
          className="health-bar__track"
          role="meter"
          aria-label={guard > 0 ? 'Santé et bouclier' : 'Santé'}
          aria-valuemin={0}
          aria-valuemax={scale}
          aria-valuenow={Math.max(health.current, guard)}
        >
          <span className="health-bar__fill" style={{ width: `${(health.current / scale) * 100}%` }} />
        </div>
      </div>
    </div>
  )
}
