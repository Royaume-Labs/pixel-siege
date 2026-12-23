import { classNames } from './class-names.ts'

/**
 * The HUD pixel frame. `as` picks the element; other props are passed to it.
 *
 * @param {{ as?: React.ElementType, className?: string }} props
 */
export function Panel({ as: Element = 'div', className, ...rest }: { as?: React.ElementType; className?: string }) {
  return <Element className={classNames('ui-panel', className)} {...rest} />
}
