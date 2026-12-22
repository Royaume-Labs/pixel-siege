import { toPercent } from '../screens/hud-format.js'
import { PixelIcon } from './pixel-icon.jsx'

/**
 * One segmented gauge: icon, bar filled to current / max and its text beside it.
 *
 * @param {{
 *   icon: string,
 *   label: string,
 *   tone: string,
 *   text: string,
 *   current: number,
 *   max: number,
 * }} props
 */
export function VitalRow({ icon, label, tone, text, current, max }) {
  return (
    <div className={`vital-row vital-row--${tone}`}>
      <PixelIcon name={icon} className="vital-row__icon" />
      <div
        className="vital-row__bar"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={current}
      >
        <span
          className="vital-row__fill"
          style={{ width: `${toPercent(current, max)}%` }}
        />
      </div>
      <span className="vital-row__text">{text}</span>
    </div>
  )
}
