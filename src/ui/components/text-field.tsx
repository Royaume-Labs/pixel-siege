import { Field } from '@base-ui/react/field'

export type TextFieldProps = Field.Control.Props & {
  label: string
}

/**
 * Labelled text input on Base UI. Other props go to the native `<input>`.
 */
export function TextField({ label, type = 'text', ...rest }: TextFieldProps) {
  return (
    <Field.Root className="ui-field">
      <Field.Label>{label}</Field.Label>
      <Field.Control
        type={type}
        className="ui-field__input ui-panel"
        autoComplete="off"
        spellCheck={false}
        {...rest}
      />
    </Field.Root>
  )
}
