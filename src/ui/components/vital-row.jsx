import { formatNumber, toPercent } from '../screens/hud-format.js'
import { SvgIcon } from './svg-icon.jsx'

/**
 * One vital: icon, numeric value and a bar filled to current / max.
 *
 * @param {{
 *   icon: string,
 *   label: string,
 *   className: string,
 *   current: number,
 *   max: number,
 * }} props
 */
export function VitalRow({ icon, label, className, current, max }) {
  return (
    <div className={`vital-row ${className}`}>
      <SvgIcon name={icon} className="vital-row__icon" />
      <span className="vital-row__value">{formatNumber(current)}</span>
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
    </div>
  )
}
