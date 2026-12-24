import { describe, expect, it } from 'vitest'

import {
  createBuildingColliders,
  DOOR_WIDTH,
  furnishBuilding,
  localFrame,
  partitionWalls,
  roomHeight,
  WALL_THICKNESS,
} from './buildings.ts'
import { BUILDING_SPECS } from './catalog.ts'
import { footprint, PIECE_BOUNDS } from './interiors/plan.ts'
import { INTERIORS } from './interiors/index.ts'
import type { BuildingSpec } from './types.ts'

const AT = { x: 0, y: 0, z: 0, side: 'n' } as const
const RADIUS = 0.4
const STEP = 0.1

/**
 * What a player walking in through the front door cannot reach: loot spots,
 * and either side of an inner doorway.
 */
function unreachable(spec: BuildingSpec) {
  const colliders = [
    ...createBuildingColliders(spec, AT, true),
    ...furnishBuilding(spec, AT).colliders,
  ].filter((c) => c.miny < 1.78 && c.kind !== 'roof')
  const { point } = localFrame(spec, AT)
  const key = (i: number, j: number) => `${i},${j}`
  const free = (i: number, j: number) => {
    const { x, z } = point(i * STEP, j * STEP)
    return !colliders.some(
      (c) =>
        x > c.minx - RADIUS &&
        x < c.maxx + RADIUS &&
        z > c.minz - RADIUS &&
        z < c.maxz + RADIUS,
    )
  }
  const start: [number, number] = [Math.round(spec.width / 2 / STEP), -8]
  const seen = new Set([key(...start)])
  const open = [start]
  while (open.length) {
    const [i, j] = open.pop()!
    for (const [a, b] of [
      [i + 1, j],
      [i - 1, j],
      [i, j + 1],
      [i, j - 1],
    ]) {
      const inside =
        a >= 0 && a <= spec.width / STEP && b >= -8 && b <= spec.depth / STEP
      if (!inside || seen.has(key(a, b)) || !free(a, b)) continue
      seen.add(key(a, b))
      open.push([a, b])
    }
  }
  const targets = [
    ...spec.interior!.loot,
    ...spec.interior!.partitions.flatMap(({ axis, at, doors }) =>
      doors.flatMap((door) =>
        [-0.7, 0.7].map((side) =>
          axis === 'u' ? { u: door, v: at + side } : { u: at + side, v: door },
        ),
      ),
    ),
  ]
  // A chest is taken from within a metre.
  return targets.filter(({ u, v }) => {
    return ![...seen].some((cell) => {
      const [i, j] = cell.split(',').map(Number)
      return Math.hypot(i * STEP - u, j * STEP - v) < 1
    })
  })
}

type Rect = [number, number, number, number]

const overlap = (a: Rect, b: Rect) =>
  a[0] < b[1] - 0.01 &&
  a[1] > b[0] + 0.01 &&
  a[2] < b[3] - 0.01 &&
  a[3] > b[2] + 0.01

/** Pieces of a plan that stand in a wall, a doorway or one another. */
function misplaced(spec: BuildingSpec) {
  const { width: w, depth: d } = spec
  const t = WALL_THICKNESS
  const walls = partitionWalls(spec)
  const front = w / 2 - DOOR_WIDTH / 2
  // Enemies steer to a point 1.2 m in, with their own width around it.
  const doorways: Rect[] = [[front, front + DOOR_WIDTH, 0, 1.65]]
  for (const { axis, at, doors } of spec.interior!.partitions) {
    for (const door of doors) {
      const gap = [door - DOOR_WIDTH / 2, door + DOOR_WIDTH / 2] as const
      const reach = [at - 0.9, at + 0.9] as const
      doorways.push(axis === 'u' ? [...gap, ...reach] : [...reach, ...gap])
    }
  }
  const found: string[] = []
  const solids: [string, Rect][] = []
  for (const piece of spec.interior!.pieces) {
    const [a, b] = footprint(piece.model, piece.turn)
    const rect: Rect = [
      piece.u - a / 2,
      piece.u + a / 2,
      piece.v - b / 2,
      piece.v + b / 2,
    ]
    const name = `${piece.model.split('/')[1]} at ${piece.u},${piece.v}`
    const inside =
      rect[0] >= t - 0.06 &&
      rect[1] <= w - t + 0.06 &&
      rect[2] >= t - 0.06 &&
      rect[3] <= d - t + 0.06
    if (!inside) found.push(`${name} leaves the building`)
    const [, y0, , , y1] = PIECE_BOUNDS[piece.model].box
    if (piece.y + y1 - y0 > roomHeight(spec) + 0.01) {
      found.push(`${name} goes through the ceiling`)
    }
    if (!piece.solid) continue
    if (walls.some((wall) => overlap(rect, wall))) {
      found.push(`${name} stands in a wall`)
    }
    if (doorways.some((door) => overlap(rect, door))) {
      found.push(`${name} stands in a doorway`)
    }
    for (const [other, taken] of solids) {
      if (overlap(rect, taken)) found.push(`${name} overlaps ${other}`)
    }
    solids.push([name, rect])
  }
  return found
}

describe('enterable buildings', () => {
  const enterable = Object.values(BUILDING_SPECS).filter((s) => s.interior)

  it('has a scene for each, and no scene without a building', () => {
    expect(enterable.map((s) => s.id).sort()).toEqual(
      Object.keys(INTERIORS).sort(),
    )
  })

  it.each(enterable)('$id: the scene stands clear', (spec) => {
    expect(misplaced(spec)).toEqual([])
  })

  it.each(enterable)('$id: no furniture cuts a room off', (spec) => {
    expect(unreachable(spec)).toEqual([])
  })
})
