import { NumberField } from '@base-ui/react/number-field'

export interface BaseNumberFieldProps {
  label: string
  defaultValue: number
}

export function BaseNumberField({ label, defaultValue }: BaseNumberFieldProps) {
  return (
    <NumberField.Root defaultValue={defaultValue} min={0} max={120}>
      <NumberField.Group className="bui-inline">
        <NumberField.Decrement className="ui-button ui-button--secondary">
          −
        </NumberField.Decrement>
        <NumberField.Input
          aria-label={label}
          className="bui-control bui-control--number ui-panel"
        />
        <NumberField.Increment className="ui-button ui-button--secondary">
          +
        </NumberField.Increment>
      </NumberField.Group>
    </NumberField.Root>
  )
}
