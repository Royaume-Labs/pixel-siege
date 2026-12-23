import type { ButtonHTMLAttributes, ElementType } from 'react'
import { classNames } from './class-names.ts'

/** Button attributes cover those of every element a panel is drawn as. */
export type PanelProps = ButtonHTMLAttributes<HTMLElement> & {
  as?: ElementType
}

/**
 * The HUD pixel frame. `as` picks the element; other props are passed to it.
 */
export function Panel({ as: Element = 'div', className, ...rest }: PanelProps) {
  return <Element className={classNames('ui-panel', className)} {...rest} />
}
