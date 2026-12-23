import { PIXEL_ICON_MAPS } from './pixel-icon-maps.ts'

/**
 * Inline SVG pixel-art icon looked up by name in `pixel-icon-maps.js`.
 *
 * @param {{ name: string, className?: string }} props
 */
export function PixelIcon({ name, className = '' }: { name: string; className?: string }) {
  const rows = PIXEL_ICON_MAPS[name]
  if (!rows) return null

  const path = rows
    .flatMap((row: any, y: any) =>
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
