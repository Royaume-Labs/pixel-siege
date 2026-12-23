import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { useId } from 'react'

/**
 * Exclusive choice drawn as square tiles, on a Base UI radio group (arrow keys
 * work). This is the game's radio button: there is no round one.
 *
 * @param {{
 *   legend: string,
 *   options: { value: string, label: string, description?: string }[],
 *   value: string,
 *   onChange: (value: string) => void,
 * }} props
 */
export function OptionGroup({ legend, options, value, onChange }: {
    legend: string
    options: { value: string; label: string; description?: string }[]
    value: string
    onChange: (value: string) => void
  }) {
  const legendId = useId()

  return (
    <RadioGroup
      className="ui-options"
      aria-labelledby={legendId}
      value={value}
      onValueChange={onChange}
    >
      <span className="ui-options__legend" id={legendId}>
        {legend}
      </span>
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className="ui-panel ui-option"
        >
          <span className="ui-option__label">{option.label}</span>
          {option.description && (
            <span className="ui-option__description">{option.description}</span>
          )}
        </Radio.Root>
      ))}
    </RadioGroup>
  )
}
