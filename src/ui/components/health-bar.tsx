import { formatNumber } from '../screens/hud-format.ts'

const CELLS = 10
/** A heart made of blocks: rows of the 9 x 8 pixel drawing. */
const HEART =
  'M1 0h2v1h1v1h1V1h1V0h2v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1z'

export interface HealthBarProps {
  health: { current: number; max: number }
  /** Shield points: the blue start of the bar, lost first. */
  guard: number
}

/**
 * Health and shield in one bar of cells: the shield turns the first cells blue
 * and gives them back to the health colour as it wears off.
 */
export function HealthBar({ health, guard }: HealthBarProps) {
  const scale = Math.max(health.max, health.current, guard)
  const filled = (value: number) => Math.ceil((value / scale) * CELLS)
  return (
    <div className="health-bar">
      <svg
        className="health-bar__heart"
        viewBox="-0.5 -0.5 10 9"
        aria-hidden="true"
      >
        <path d={HEART} />
      </svg>
      <span className="health-bar__text">{formatNumber(health.current)}</span>
      <div
        className="health-bar__cells"
        role="meter"
        aria-label={guard > 0 ? 'Santé et bouclier' : 'Santé'}
        aria-valuemin={0}
        aria-valuemax={scale}
        aria-valuenow={Math.max(health.current, guard)}
      >
        {Array.from({ length: CELLS }, (_, index) => (
          <span
            key={index}
            className={
              index < filled(guard)
                ? 'health-bar__cell health-bar__cell--guard'
                : index < filled(health.current)
                  ? 'health-bar__cell health-bar__cell--full'
                  : 'health-bar__cell'
            }
          />
        ))}
      </div>
    </div>
  )
}
