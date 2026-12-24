import { Button as BaseButton } from '@base-ui/react/button'
import { classNames } from './class-names.ts'

export type ButtonProps = Omit<BaseButton.Props, 'className'> & {
  variant?: 'primary' | 'secondary' | 'nav'
  size?: 'medium' | 'small'
  className?: string
}

/**
 * Chunky pixel button on Base UI. Other props (`onClick`, `disabled`,
 * `aria-*`) go to the native `<button>`.
 */
export function Button({
  variant = 'secondary',
  size = 'medium',
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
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
