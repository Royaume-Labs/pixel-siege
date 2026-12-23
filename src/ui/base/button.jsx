import { Button } from '@base-ui/react/button'

/** @param {{ variant?: 'primary' | 'secondary' }} props */
export function BaseButton({ variant = 'secondary', ...rest }) {
  return <Button className={`ui-button ui-button--${variant}`} {...rest} />
}
