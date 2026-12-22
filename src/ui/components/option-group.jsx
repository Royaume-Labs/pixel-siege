import { useId } from 'react'
import { Panel } from './panel.jsx'

/**
 * Exclusive choice drawn as tiles, on native radio inputs (arrow keys work).
 *
 * @param {{
 *   legend: string,
 *   options: { value: string, label: string, description?: string }[],
 *   value: string,
 *   onChange: (value: string) => void,
 * }} props
 */
export function OptionGroup({ legend, options, value, onChange }) {
  const name = useId()

  return (
    <fieldset className="ui-options">
      <legend className="ui-options__legend">{legend}</legend>
      {options.map((option) => (
        <Panel as="label" key={option.value} className="ui-option">
          <input
            type="radio"
            className="ui-option__input"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span className="ui-option__label">{option.label}</span>
          {option.description && (
            <span className="ui-option__description">{option.description}</span>
          )}
        </Panel>
      ))}
    </fieldset>
  )
}
