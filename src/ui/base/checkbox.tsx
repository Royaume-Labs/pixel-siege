import { Checkbox } from '@base-ui/react/checkbox'

export interface BaseCheckboxProps {
  label: string
  value?: string
  defaultChecked?: boolean
}

export function BaseCheckbox({ label, ...rest }: BaseCheckboxProps) {
  return (
    <label className="bui-choice">
      <Checkbox.Root className="bui-box ui-panel" {...rest}>
        <Checkbox.Indicator className="bui-mark" />
      </Checkbox.Root>
      {label}
    </label>
  )
}
