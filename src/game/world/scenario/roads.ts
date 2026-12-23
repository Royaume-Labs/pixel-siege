import type { SeededRandom } from '../../core/rng.ts'
import { HALF_EXTENT } from './bounds.ts'
import type { RoadPiece, RoadShape, Side } from './types.ts'

/** Side of a layout cell in metres: one road piece. */
export const CELL_SIZE = 8
/** Cells per side of the map. */
export const GRID_SIZE = (HALF_EXTENT * 2) / CELL_SIZE

export const ROAD_LINKS: Readonly<Record<Side, number>> = {
  n: 1,
  e: 2,
  s: 4,
  w: 8,
}

export const STEPS: Readonly<Record<Side, readonly [number, number]>> = {
  n: [0, -1],
  e: [1, 0],
  s: [0, 1],
  w: [-1, 0],
}

const SIDES: readonly Side[] = ['n', 'e', 's', 'w']

export const cellCentre = (index: number) =>
  -HALF_EXTENT + (index + 0.5) * CELL_SIZE

export const cellKey = (i: number, j: number) => j * GRID_SIZE + i

function shapeOf(links: number): RoadShape {
  const count = SIDES.filter((side) => links & ROAD_LINKS[side]).length
  if (count === 4) return 'cross'
  if (count === 3) return 'tee'
  if (count <= 1) return 'end'
  return links === 5 || links === 10 ? 'straight' : 'corner'
}

export interface DistrictCell {
  i: number
  j: number
}

/** A town street grid, in cells. */
export interface StreetGrid {
  fromI: number
  toI: number
  fromJ: number
  toJ: number
  stepI: number
  stepJ: number
}

/**
 * Carve a connected road network: one bending main road from the west edge to
 * the east edge, an avenue from it to every district, then the street grid of
 * every town. Every road starts on an existing road cell, so the
 * network is connected by construction.
 *
 * With a `rail` option, the network keeps off the rows along the line and only
 * crosses it, straight, on the listed columns.
 */
export function createRoads(
  rng: SeededRandom,
  districts: readonly DistrictCell[],
  rail?: {
    row: number
    crossings: readonly number[]
  },
  grids: readonly StreetGrid[] = [],
): RoadPiece[] {
  const links = new Map<number, number>()

  const join = (i: number, j: number, side: Side) => {
    const [di, dj] = STEPS[side]
    const opposite = SIDES[(SIDES.indexOf(side) + 2) % 4]
    const from = cellKey(i, j)
    const to = cellKey(i + di, j + dj)
    links.set(from, (links.get(from) ?? 0) | ROAD_LINKS[side])
    links.set(to, (links.get(to) ?? 0) | ROAD_LINKS[opposite])
  }

  let i = 1
  let j = rng.int(GRID_SIZE / 2 - 3, GRID_SIZE / 2 + 2)
  let bent = true
  while (i < GRID_SIZE - 2) {
    if (!bent && rng.chance(0.25)) {
      const side: Side = rng.chance(0.5) ? 'n' : 's'
      // It wanders within a central band, well clear of any rail row.
      if (Math.abs(j + STEPS[side][1] - (GRID_SIZE / 2 - 0.5)) < 4) {
        join(i, j, side)
        j += STEPS[side][1]
        bent = true
        continue
      }
    }
    join(i, j, 'e')
    i += 1
    bent = false
  }

  /** Straight run from the main road, on a column of its own. */
  const avenue = (column: number, to: number) => {
    let row = 0
    while (!links.has(cellKey(column, row))) row++
    const side: Side = to > row ? 's' : 'n'
    while (row !== to) {
      join(column, row, side)
      row += STEPS[side][1]
    }
  }
  for (const district of districts) avenue(district.i, district.j)
  // Past the line on the rail side, so that every avenue has its crossing.
  if (rail) {
    const beyond = rail.row + (rail.row < GRID_SIZE / 2 ? -6 : 6)
    for (const column of rail.crossings) avenue(column, beyond)
  }

  // Town grids: every street from one corner to the other.
  for (const grid of grids) {
    for (let jj = grid.fromJ; jj <= grid.toJ; jj += grid.stepJ) {
      for (let ii = grid.fromI; ii < grid.toI; ii++) join(ii, jj, 'e')
    }
    for (let ii = grid.fromI; ii <= grid.toI; ii += grid.stepI) {
      for (let jj = grid.fromJ; jj < grid.toJ; jj++) join(ii, jj, 's')
    }
  }

  return [...links.entries()].map(([key, mask]) => {
    const ci = key % GRID_SIZE
    const cj = Math.floor(key / GRID_SIZE)
    return {
      i: ci,
      j: cj,
      x: cellCentre(ci),
      z: cellCentre(cj),
      links: mask,
      shape: shapeOf(mask),
    }
  })
}
