import { SVG_ICON_SHAPES } from './svg-icon-paths.js'

/**
 * Inline SVG icon looked up by name in `svg-icon-paths.js`.
 *
 * @param {{ name: string, className?: string }} props
 */
export function SvgIcon({ name, className = '' }) {
  const shapes = SVG_ICON_SHAPES[name]
  if (!shapes) return null

  return (
    <svg
      className={`svg-icon ${className}`.trim()}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      {shapes.map((shape, index) =>
        shape.stroke ? (
          <path
            key={index}
            d={shape.d}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path key={index} d={shape.d} fill="currentColor" />
        ),
      )}
    </svg>
  )
}
