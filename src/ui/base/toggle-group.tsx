import { ToggleGroup } from '@base-ui/react/toggle-group'
import { BaseToggle } from './toggle.tsx'

export interface BaseToggleGroupProps {
  label: string
  options: string[]
}

export function BaseToggleGroup({ label, options }: BaseToggleGroupProps) {
  return (
    <ToggleGroup
      aria-label={label}
      defaultValue={[options[0]]}
      className="bui-inline"
    >
      {options.map((option) => (
        <BaseToggle key={option} value={option}>
          {option}
        </BaseToggle>
      ))}
    </ToggleGroup>
  )
}
