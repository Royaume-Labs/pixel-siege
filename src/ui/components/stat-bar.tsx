import { Gauge } from './gauge.tsx'

/**
 * One labelled value on a gauge, for briefings and summaries.
 *
 * @param {{ label: string, current: number, max: number, text: string }} props
 */
export function StatBar({ label, current, max, text }: { label: string; current: number; max: number; text: string }) {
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
