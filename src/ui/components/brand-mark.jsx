import { SvgIcon } from './svg-icon.jsx'

/**
 * Game title with its star emblem, at the top left.
 */
export function BrandMark() {
  return (
    <div className="brand-mark">
      <SvgIcon name="star" className="brand-mark__emblem" />
      <span className="brand-mark__name">
        PIXEL<span className="brand-mark__accent">-SIEGE</span>
      </span>
    </div>
  )
}
