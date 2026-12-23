import { Field } from '@base-ui/react/field'

/**
 * Labelled text input on Base UI. Other props go to the native `<input>`.
 *
 * @param {{ label: string }} props
 */
export function TextField({ label, type = 'text', ...rest }: { label: string }) {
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
