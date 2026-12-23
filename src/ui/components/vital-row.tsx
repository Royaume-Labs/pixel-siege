import { Gauge } from './gauge.tsx'
import { PixelIcon } from './pixel-icon.tsx'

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
export function VitalRow({ icon, label, tone, text, current, max }: {
    icon: string
    label: string
    tone: string
    text: string
    current: number
    max: number
  }) {
  return (
    <div className={`vital-row vital-row--${tone}`}>
      <PixelIcon name={icon} className="vital-row__icon" />
      <Gauge
        className="vital-row__bar"
        label={label}
        current={current}
        max={max}
      />
      <span className="vital-row__text">{text}</span>
    </div>
  )
}
