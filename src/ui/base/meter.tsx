import { Meter } from '@base-ui/react/meter'

/** @param {{ label: string, value: number }} props `value` from 0 to 100. */
export function BaseMeter({ label, value }: { label: string; value: number }) {
  return (
    <Meter.Root value={value} className="bui-measure">
      <Meter.Label>{label}</Meter.Label>
      <Meter.Value />
      <Meter.Track className="ui-gauge ui-panel">
        <Meter.Indicator className="bui-indicator" />
      </Meter.Track>
    </Meter.Root>
  )
}
