import { Progress } from '@base-ui/react/progress'

export interface BaseProgressProps {
  label: string
  value: number
}

/** `value` from 0 to 100. */
export function BaseProgress({ label, value }: BaseProgressProps) {
  return (
    <Progress.Root value={value} className="bui-measure">
      <Progress.Label>{label}</Progress.Label>
      <Progress.Value />
      <Progress.Track className="ui-gauge ui-panel">
        <Progress.Indicator className="bui-indicator" />
      </Progress.Track>
    </Progress.Root>
  )
}
