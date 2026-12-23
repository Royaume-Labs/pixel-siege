import { classNames } from './class-names.js'

/**
 * Chunky pixel button. Other props (`onClick`, `disabled`, `aria-*`) go to the
 * native `<button>`.
 *
 * @param {{
 *   variant?: 'primary' | 'secondary' | 'nav',
 *   size?: 'medium' | 'small',
 *   className?: string,
 * }} props
 */
export function Button({
  variant = 'secondary',
  size = 'medium',
  className,
  type = 'button',
  ...rest
}) {
  return (
    <button
      type={type}
      className={classNames(
        'ui-button',
        `ui-button--${variant}`,
        size === 'small' && 'ui-button--small',
        className,
      )}
      {...rest}
    />
  )
}
