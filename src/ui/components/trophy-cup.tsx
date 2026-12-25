import type { TrophyTier } from '../screens/trophies.ts'

/** `[light, dark]` metal of each tier. */
const METALS: Record<TrophyTier, [string, string]> = {
  none: ['#4a505c', '#343943'],
  bronze: ['#d08a4e', '#8c5428'],
  silver: ['#e6ecf2', '#9aa6b4'],
  gold: ['#ffd23f', '#c08a10'],
  platinum: ['#8ff4ff', '#4aa0e0'],
}

/** `[x, y, width, height, shade]` blocks of the cup, on a 16 pixel grid. */
const BLOCKS = [
  [3, 1, 10, 2, 0],
  [4, 3, 8, 4, 0],
  [5, 7, 6, 2, 0],
  [6, 9, 4, 1, 1],
  [7, 10, 2, 2, 1],
  [5, 12, 6, 1, 0],
  [4, 13, 8, 2, 1],
  [1, 2, 2, 1, 1],
  [1, 3, 1, 3, 1],
  [2, 6, 2, 1, 1],
  [13, 2, 2, 1, 1],
  [14, 3, 1, 3, 1],
  [12, 6, 2, 1, 1],
  [10, 3, 2, 4, 1],
]
/** Higher tiers are crowned and shine. */
const CROWN: Partial<Record<TrophyTier, number[][]>> = {
  gold: [[7, 0, 2, 1, 0]],
  platinum: [
    [3, 0, 2, 1, 0],
    [7, 0, 2, 1, 0],
    [11, 0, 2, 1, 0],
    [6, 4, 2, 2, 2],
  ],
}

export function TrophyCup({ tier }: { tier: TrophyTier }) {
  const shades = [...METALS[tier], '#ffffff']
  return (
    <svg
      className="trophy__cup"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {[...BLOCKS, ...(CROWN[tier] ?? [])].map(
        ([x, y, width, height, shade]) => (
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width={width}
            height={height}
            fill={shades[shade]}
          />
        ),
      )}
    </svg>
  )
}
