import { Panel } from './panel.jsx'

/**
 * Labelled text input. Other props go to the native `<input>`.
 *
 * @param {{ label: string }} props
 */
export function TextField({ label, type = 'text', ...rest }) {
  return (
    <label className="ui-field">
      <span>{label}</span>
      <Panel
        as="input"
        type={type}
        className="ui-field__input"
        autoComplete="off"
        spellCheck={false}
        {...rest}
      />
    </label>
  )
}
