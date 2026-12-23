import { Field } from '@base-ui/react/field'

/** @param {{ label: string, description?: string }} props */
export function BaseField({ label, description, ...rest }) {
  return (
    <Field.Root className="bui-field">
      <Field.Label>{label}</Field.Label>
      <Field.Control className="bui-control ui-panel" {...rest} />
      {description && <Field.Description>{description}</Field.Description>}
    </Field.Root>
  )
}
