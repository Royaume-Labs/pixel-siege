import { formatNumber } from "@/ui/screens/hud-format"

export interface HealthBarProps {
  health: {
    current: number
    max: number
  }
  /** Shield points: the thin steel bar over the health, lost first. */
  guard: number
  /** Endurance: the thin amber bar under the health, while the game tells it. */
  stamina?: {
    current: number
    max: number
  }
}

/**
 * The health as a wide bar with its figure, the shield as a thin bar of its
 * own above while there is one, and the endurance as a thin bar under.
 */
export const HealthBar = ({ health, guard, stamina }: HealthBarProps) => {
  const scale = Math.max(health.max, health.current, guard, 1)

  return (
    <div className="health-bar">
      <span className="health-bar__text hud-figure">{formatNumber(health.current)}</span>
      <div className="health-bar__bars">
        {guard > 0 && <span className="health-bar__guard" style={{ width: `${(guard / scale) * 100}%` }} />}
        <div
          className="health-bar__track"
          role="meter"
          aria-label={guard > 0 ? "Santé et bouclier" : "Santé"}
          aria-valuemin={0}
          aria-valuemax={scale}
          aria-valuenow={Math.max(health.current, guard)}
        >
          <span className="health-bar__fill" style={{ width: `${(health.current / scale) * 100}%` }} />
        </div>
        {stamina && (
          <div
            className="health-bar__stamina"
            role="meter"
            aria-label="Endurance"
            aria-valuemin={0}
            aria-valuemax={stamina.max}
            aria-valuenow={stamina.current}
          >
            <span className="health-bar__stamina-fill" style={{ width: `${(stamina.current / Math.max(1, stamina.max)) * 100}%` }} />
          </div>
        )}
      </div>
    </div>
  )
}
