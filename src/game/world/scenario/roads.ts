import type { SeededRandom } from '../../core/rng.js'
import { WORLD_HALF_EXTENT } from '../world-constants.js'
import type { RoadPiece, RoadShape, Side } from './types.ts'

/** Side of a layout cell in metres: one road piece. */
export const CELL_SIZE = 8
/** Cells per side of the map. */
export const GRID_SIZE = (WORLD_HALF_EXTENT * 2) / CELL_SIZE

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
  -WORLD_HALF_EXTENT + (index + 0.5) * CELL_SIZE

export const cellKey = (i: number, j: number) => j * GRID_SIZE + i

const inRange = (value: number) => value >= 1 && value <= GRID_SIZE - 2

function shapeOf(links: number): RoadShape {
  const count = SIDES.filter((side) => links & ROAD_LINKS[side]).length
  if (count === 4) return 'cross'
  if (count === 3) return 'tee'
  if (count <= 1) return 'end'
  return links === 5 || links === 10 ? 'straight' : 'corner'
}

/**
 * Carve a connected road network: one bending main road from the west edge to
 * the east edge, then side streets grown from it. Every street starts on an
 * existing road cell, so the network is connected by construction.
 */
export function createRoads(rng: SeededRandom): RoadPiece[] {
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
  let j = rng.int(7, GRID_SIZE - 8)
  let bent = true
  while (i < GRID_SIZE - 2) {
    if (!bent && rng.chance(0.25)) {
      const side: Side = rng.chance(0.5) ? 'n' : 's'
      if (inRange(j + STEPS[side][1])) {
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

  const grow = (start: number, side: Side, length: number) => {
    let ci = start % GRID_SIZE
    let cj = Math.floor(start / GRID_SIZE)
    const [di, dj] = STEPS[side]
    for (let step = 0; step < length; step++) {
      const ni = ci + di
      const nj = cj + dj
      if (!inRange(ni) || !inRange(nj)) return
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

  const streets = rng.int(7, 11)
  for (let street = 0; street < streets; street++) {
    const start = rng.pick([...links.keys()])
    const horizontal = (links.get(start)! & 10) !== 0
    const side: Side = horizontal
      ? rng.pick<Side>(['n', 's'])
      : rng.pick<Side>(['e', 'w'])
    grow(start, side, rng.int(3, 8))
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
