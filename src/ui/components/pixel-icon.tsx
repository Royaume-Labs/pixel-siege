import { PIXEL_ICON_MAPS } from './pixel-icon-maps.ts'

export interface PixelIconProps {
  name: string
  className?: string
}

/**
 * Inline SVG pixel-art icon looked up by name in `pixel-icon-maps.ts`.
 */
export function PixelIcon({ name, className = '' }: PixelIconProps) {
  const rows = (PIXEL_ICON_MAPS as Readonly<Record<string, string[]>>)[name]
  if (!rows) return null

  const path = rows
    .flatMap((row, y) =>
      [...row].map((pixel, x) => (pixel === '#' ? `M${x} ${y}h1v1h-1z` : '')),
    )
    .join('')

  return (
    <svg
      className={`pixel-icon ${className}`.trim()}
      viewBox={`0 0 ${rows[0].length} ${rows.length}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <path d={path} fill="currentColor" />
    </svg>
  )
}
