import { Checkbox } from '@base-ui/react/checkbox'

/** @param {{ label: string, value?: string, defaultChecked?: boolean }} props */
export function BaseCheckbox({ label, ...rest }: { label: string; value?: string; defaultChecked?: boolean }) {
  return (
    <label className="bui-choice">
      <Checkbox.Root className="bui-box ui-panel" {...rest}>
        <Checkbox.Indicator className="bui-mark" />
      </Checkbox.Root>
      {label}
    </label>
  )
}
