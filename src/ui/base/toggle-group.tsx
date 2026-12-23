import { ToggleGroup } from '@base-ui/react/toggle-group'
import { BaseToggle } from './toggle.tsx'

/** @param {{ label: string, options: string[] }} props */
export function BaseToggleGroup({ label, options }: { label: string; options: string[] }) {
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
