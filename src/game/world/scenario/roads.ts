import type { SeededRandom } from '../../core/rng.js'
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

const inRange = (value: number) => value >= 1 && value <= GRID_SIZE - 2

function shapeOf(links: number): RoadShape {
  const count = SIDES.filter((side) => links & ROAD_LINKS[side]).length
  if (count === 4) return 'cross'
  if (count === 3) return 'tee'
  if (count <= 1) return 'end'
  return links === 5 || links === 10 ? 'straight' : 'corner'
}

/** Cells around a district centre that its streets and lots may use. */
export const DISTRICT_RADIUS = 15

export interface DistrictCell {
  i: number
  j: number
}

export const inDistrict = (i: number, j: number, district: DistrictCell) =>
  Math.abs(i - district.i) <= DISTRICT_RADIUS &&
  Math.abs(j - district.j) <= DISTRICT_RADIUS

/**
 * Carve a connected road network: one bending main road from the west edge to
 * the east edge, an avenue from it to every district, then side streets grown
 * around each district. Every road starts on an existing road cell, so the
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
    blocked: ReadonlySet<number>
  },
): RoadPiece[] {
  const beside = (j: number) => rail && Math.abs(j - rail.row) === 1
  const crossable = (i: number) =>
    rail !== undefined && rail.crossings.includes(i)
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

  const grow = (start: number, side: Side, length: number) => {
    let ci = start % GRID_SIZE
    let cj = Math.floor(start / GRID_SIZE)
    const [di, dj] = STEPS[side]
    for (let step = 0; step < length; step++) {
      const ni = ci + di
      const nj = cj + dj
      if (!inRange(ni) || !inRange(nj)) return
      if (rail) {
        const vertical = di === 0
        if (rail.blocked.has(cellKey(ni, nj))) return
        if (beside(nj) && !(vertical && crossable(ni))) return
        if (nj === rail.row) {
          // Cross in one go: the line never carries a junction or a corner.
          if (!vertical || !crossable(ni)) return
          join(ci, cj, side)
          join(ni, nj, side)
          cj = nj + dj
          continue
        }
      }
      if (links.has(cellKey(ni, nj))) {
        join(ci, cj, side)
        return
      }
      // Never run alongside another street: that would merge into a slab.
      const crowded = SIDES.some((other) => {
        const oi = ni + STEPS[other][0]
        const oj = nj + STEPS[other][1]
        return (oi !== ci || oj !== cj) && links.has(cellKey(oi, oj))
      })
      if (crowded) return
      join(ci, cj, side)
      ci = ni
      cj = nj
    }
  }

  for (const district of districts) {
    const streets = rng.int(16, 24)
    for (let street = 0; street < streets; street++) {
      const start = rng.pick(
        [...links.keys()].filter((key) => {
          const row = Math.floor(key / GRID_SIZE)
          return row !== rail?.row && inDistrict(key % GRID_SIZE, row, district)
        }),
      )
      const horizontal = (links.get(start)! & 10) !== 0
      const side: Side = horizontal
        ? rng.pick<Side>(['n', 's'])
        : rng.pick<Side>(['e', 'w'])
      grow(start, side, rng.int(3, 11))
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
