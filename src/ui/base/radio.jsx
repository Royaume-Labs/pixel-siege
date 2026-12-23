import { Radio } from '@base-ui/react/radio'

/** @param {{ value: string, label: string }} props Use inside a radio group. */
export function BaseRadio({ value, label }) {
  return (
    <label className="bui-choice">
      <Radio.Root value={value} className="bui-box bui-box--round ui-panel">
        <Radio.Indicator className="bui-mark" />
      </Radio.Root>
      {label}
    </label>
  )
}
