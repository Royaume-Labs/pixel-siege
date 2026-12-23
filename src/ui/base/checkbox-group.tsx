import { CheckboxGroup } from '@base-ui/react/checkbox-group'
import { BaseCheckbox } from './checkbox.tsx'

/** @param {{ label: string, options: string[] }} props */
export function BaseCheckboxGroup({ label, options }: { label: string; options: string[] }) {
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
