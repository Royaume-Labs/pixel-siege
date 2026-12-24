import { CheckboxGroup } from '@base-ui/react/checkbox-group'
import { BaseCheckbox } from './checkbox.tsx'

export interface BaseCheckboxGroupProps {
  label: string
  options: string[]
}

export function BaseCheckboxGroup({ label, options }: BaseCheckboxGroupProps) {
  return (
    <CheckboxGroup
      aria-label={label}
      defaultValue={[options[0]]}
      className="bui-stack"
    >
      {options.map((option) => (
        <BaseCheckbox key={option} value={option} label={option} />
      ))}
    </CheckboxGroup>
  )
}
