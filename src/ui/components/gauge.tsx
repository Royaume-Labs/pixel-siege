import { toPercent } from "@/ui/screens/hud-format"
import { classNames } from "@/ui/components/class-names"
import { Panel } from "@/ui/components/panel"

export interface GaugeProps {
  label: string
  current: number
  max: number
  className?: string
}

/**
 * Segmented bar filled to current / max, in the current text colour.
 *
 * `label` is the French accessible name.
 */
export const Gauge = ({ label, current, max, className }: GaugeProps) => {
  return (
    <Panel className={classNames("ui-gauge", className)} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={current}>
      <span className="ui-gauge__fill" style={{ width: `${toPercent(current, max)}%` }} />
    </Panel>
  )
}
