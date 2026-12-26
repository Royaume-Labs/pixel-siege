import { PixelIcon } from './pixel-icon.tsx'
import { Panel } from './panel.tsx'
import { formatNumber, getHealthTone } from '../screens/hud-format.ts'

export interface HealthBarProps {
  health: { current: number; max: number }
  /** Shield points: the blue start of the bar, lost first. */
  guard: number
}

/**
 * Health and shield in one bar: the shield turns the start of the bar blue and
 * gives it back to the health colour as it wears off.
 */
export function HealthBar({ health, guard }: HealthBarProps) {
  const scale = Math.max(health.max, health.current, guard)
  const share = (value: number) => `${(value / scale) * 100}%`
  return (
    <div
      className={`vital-row vital-row--${getHealthTone(health.current, health.max)}`}
    >
      <PixelIcon name="heart" className="vital-row__icon" />
      <Panel
        className="ui-gauge vital-row__bar health-bar"
        role="meter"
        aria-label={guard > 0 ? 'Santé et bouclier' : 'Santé'}
        aria-valuemin={0}
        aria-valuemax={scale}
        aria-valuenow={Math.max(health.current, guard)}
      >
        <span
          className="ui-gauge__fill"
          style={{ width: share(health.current) }}
        />
        {guard > 0 && (
          <span
            className="ui-gauge__fill health-bar__guard"
            style={{ width: share(guard) }}
          />
        )}
      </Panel>
      <span className="vital-row__text">
        {guard > 0 && (
          <span className="health-bar__points">{formatNumber(guard)}+</span>
        )}
        {formatNumber(health.current)}
        {guard > 0 ? '' : ` / ${formatNumber(health.max)}`}
      </span>
    </div>
  )
}
