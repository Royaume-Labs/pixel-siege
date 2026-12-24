import { Gauge } from './gauge.tsx'

export interface StatBarProps {
  label: string
  current: number
  max: number
  text: string
}

/**
 * One labelled value on a gauge, for briefings and summaries.
 */
export function StatBar({ label, current, max, text }: StatBarProps) {
  return (
    <div className="ui-stat">
      <span className="ui-stat__label">{label}</span>
      <Gauge
        className="ui-stat__gauge"
        label={label}
        current={current}
        max={max}
      />
      <span className="ui-stat__value">{text}</span>
    </div>
  )
}
