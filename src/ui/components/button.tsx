import { Button as BaseButton } from '@base-ui/react/button'
import { classNames } from './class-names.ts'

/**
 * Chunky pixel button on Base UI. Other props (`onClick`, `disabled`,
 * `aria-*`) go to the native `<button>`.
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
}: {
    variant?: 'primary' | 'secondary' | 'nav'
    size?: 'medium' | 'small'
    className?: string
  }) {
  return (
    <BaseButton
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
