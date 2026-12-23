import { Gauge } from './gauge.tsx'
import { PixelIcon } from './pixel-icon.tsx'

export interface VitalRowProps {
  icon: string
  label: string
  tone: string
  text: string
  current: number
  max: number
}

/**
 * One segmented gauge: icon, bar filled to current / max and its text beside it.
 */
export function VitalRow({
  icon,
  label,
  tone,
  text,
  current,
  max,
}: VitalRowProps) {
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
