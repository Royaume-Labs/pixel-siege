import type { ComponentPropsWithoutRef, ElementType } from 'react'
import { classNames } from './class-names.ts'

export type HudFrameProps = ComponentPropsWithoutRef<'div'> & {
  as?: ElementType
  /** Corners of the frame, in the coordinates of `size`. */
  shape: string
  size: readonly [number, number]
}

/**
 * A slanted red frame of the HUD. The corners stretch with the element, the
 * border keeps its width.
 */
export function HudFrame({
  as: Element = 'div',
  shape,
  size: [width, height],
  className,
  children,
  ...rest
}: HudFrameProps) {
  return (
    <Element className={classNames('hud-frame', className)} {...rest}>
      <svg
        className="hud-frame__shape"
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <polygon className="hud-frame__outline" points={shape} />
        <polygon className="hud-frame__border" points={shape} />
      </svg>
      {children}
    </Element>
  )
}
