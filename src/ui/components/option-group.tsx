import { Radio } from "@base-ui/react/radio"
import { RadioGroup } from "@base-ui/react/radio-group"
import { useId } from "react"
import { PadlockIcon } from "@/ui/components/padlock-icon"

export interface OptionGroupProps {
  legend: string
  options: {
    value: string
    label: string
    description?: string
    image?: string
    /** Shut until something: it cannot be picked, and `badge` says what it waits for. */
    disabled?: boolean
    badge?: string
  }[]
  value: string
  onChange: (value: string) => void
  /** Said at each click on a tile, the one checked too: a way into what it names. */
  onPick?: (value: string) => void
}

/**
 * Exclusive choice drawn as square tiles, on a Base UI radio group (arrow keys
 * work). This is the game's radio button: there is no round one.
 */
export const OptionGroup = ({ legend, options, value, onChange, onPick }: OptionGroupProps) => {
  const legendId = useId()

  return (
    <RadioGroup
      className="ui-options"
      aria-labelledby={legendId}
      value={value}
      onValueChange={onChange}
      // The library keeps no handler on a tile inside a group: the tile clicked is read from the group.
      onClick={(event) => {
        const tiles = [...event.currentTarget.querySelectorAll('[role="radio"]')]
        const at = tiles.indexOf(event.target as Element)

        if (at >= 0 && !options[at]!.disabled) onPick?.(options[at]!.value)
      }}
    >
      <span className="ui-options__legend" id={legendId}>
        {legend}
      </span>
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className="ui-panel ui-option"
          disabled={option.disabled}
          aria-label={option.badge ? `${option.label}, ${option.badge}` : undefined}
        >
          {option.image && <img className="ui-option__image" src={option.image} alt="" />}
          <span className="ui-option__label">{option.label}</span>
          {option.description && <span className="ui-option__description">{option.description}</span>}
          {option.badge && (
            <span className="ui-option__badge">
              {option.disabled && <PadlockIcon />}
              {option.badge}
            </span>
          )}
        </Radio.Root>
      ))}
    </RadioGroup>
  )
}
