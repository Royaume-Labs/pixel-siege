import type { HudZone } from '../screens/hud-types.ts'

/** Pixel drawings on an 11 x 8 grid, all centred. */
const PATHS: Readonly<Record<HudZone['kind'], string>> = Object.freeze({
  town: 'M0 0h1v1h-1zM2 0h1v1h-1zM8 0h1v1h-1zM10 0h1v1h-1zM0 1h3v1h-3zM4 1h1v1h-1zM6 1h1v1h-1zM8 1h3v1h-3zM0 2h3v1h-3zM4 2h3v1h-3zM8 2h3v1h-3zM0 3h11v1h-11zM0 4h1v1h-1zM2 4h7v1h-7zM10 4h1v1h-1zM0 5h4v1h-4zM7 5h4v1h-4zM0 6h4v1h-4zM7 6h4v1h-4zM0 7h4v1h-4zM7 7h4v1h-4z',
  castle:
    'M0 0h1v1h-1zM2 0h1v1h-1zM8 0h1v1h-1zM10 0h1v1h-1zM0 1h3v1h-3zM4 1h1v1h-1zM6 1h1v1h-1zM8 1h3v1h-3zM0 2h3v1h-3zM4 2h3v1h-3zM8 2h3v1h-3zM0 3h11v1h-11zM0 4h1v1h-1zM2 4h7v1h-7zM10 4h1v1h-1zM0 5h4v1h-4zM7 5h4v1h-4zM0 6h4v1h-4zM7 6h4v1h-4zM0 7h4v1h-4zM7 7h4v1h-4z',
  square:
    'M0 0h1v1h-1zM5 0h1v1h-1zM10 0h1v1h-1zM0 1h2v1h-2zM4 1h3v1h-3zM9 1h2v1h-2zM0 2h3v1h-3zM4 2h3v1h-3zM8 2h3v1h-3zM0 3h11v1h-11zM0 4h11v1h-11zM0 5h11v1h-11zM0 7h11v1h-11z',
  market:
    'M1 0h9v1h-9zM0 1h11v1h-11zM0 2h11v1h-11zM0 3h1v1h-1zM2 3h1v1h-1zM4 3h1v1h-1zM6 3h1v1h-1zM8 3h1v1h-1zM10 3h1v1h-1zM1 4h1v1h-1zM9 4h1v1h-1zM1 5h1v1h-1zM9 5h1v1h-1zM1 6h1v1h-1zM3 6h5v1h-5zM9 6h1v1h-1zM1 7h1v1h-1zM3 7h5v1h-5zM9 7h1v1h-1z',
  cathedral:
    'M5 0h1v1h-1zM4 1h3v1h-3zM5 2h1v1h-1zM3 3h5v1h-5zM1 4h9v1h-9zM1 5h2v1h-2zM4 5h3v1h-3zM8 5h2v1h-2zM1 6h9v1h-9zM1 7h3v1h-3zM7 7h3v1h-3z',
  military:
    'M5 0h1v1h-1zM4 1h3v1h-3zM0 2h11v1h-11zM1 3h9v1h-9zM2 4h7v1h-7zM2 5h7v1h-7zM1 6h3v1h-3zM7 6h3v1h-3zM1 7h1v1h-1zM9 7h1v1h-1z',
  industry:
    'M8 0h2v1h-2zM8 1h2v1h-2zM0 2h1v1h-1zM4 2h1v1h-1zM8 2h2v1h-2zM0 3h2v1h-2zM4 3h2v1h-2zM8 3h2v1h-2zM0 4h3v1h-3zM4 4h3v1h-3zM8 4h2v1h-2zM0 5h11v1h-11zM0 6h1v1h-1zM2 6h2v1h-2zM5 6h2v1h-2zM8 6h3v1h-3zM0 7h11v1h-11z',
  station:
    'M2 0h7v1h-7zM2 1h1v1h-1zM8 1h1v1h-1zM2 2h1v1h-1zM8 2h1v1h-1zM2 3h7v1h-7zM2 4h7v1h-7zM2 5h2v1h-2zM5 5h1v1h-1zM7 5h2v1h-2zM3 6h5v1h-5zM1 7h2v1h-2zM8 7h2v1h-2z',
  forest:
    'M5 0h1v1h-1zM4 1h3v1h-3zM3 2h5v1h-5zM2 3h7v1h-7zM1 4h9v1h-9zM0 5h11v1h-11zM5 6h1v1h-1zM5 7h1v1h-1z',
})

/** The emblem of a quarter, in gold. */
export function ZoneIcon({ kind }: { kind: HudZone['kind'] }) {
  return (
    <svg
      className="zone-icon"
      viewBox="-0.5 -0.5 12 9"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path d={PATHS[kind]} />
    </svg>
  )
}
