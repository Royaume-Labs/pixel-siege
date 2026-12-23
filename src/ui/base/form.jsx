import { Field } from '@base-ui/react/field'
import { Form } from '@base-ui/react/form'

/** @param {{ label: string, submit: string, error: string }} props */
export function BaseForm({ label, submit, error }) {
  return (
    <Form className="bui-inline" onFormSubmit={() => {}}>
      <Field.Root name="code" className="bui-field">
        <Field.Control
          required
          aria-label={label}
          placeholder={label}
          className="bui-control ui-panel"
        />
        <Field.Error className="bui-error" match="valueMissing">
          {error}
        </Field.Error>
      </Field.Root>
      <button type="submit" className="ui-button ui-button--secondary">
        {submit}
      </button>
    </Form>
  )
}
