import { RadioGroup } from '@base-ui/react/radio-group'
import { BaseRadio } from './radio.jsx'

/** @param {{ label: string, options: string[] }} props */
export function BaseRadioGroup({ label, options }) {
  return (
    <RadioGroup
      aria-label={label}
      defaultValue={options[0]}
      className="bui-stack"
    >
      {options.map((option) => (
        <BaseRadio key={option} value={option} label={option} />
      ))}
    </RadioGroup>
  )
}
