import { describe, expect, it } from 'vitest'

import { createBuildingColliders, localFrame } from './buildings.ts'
import { BUILDING_SPECS } from './catalog.ts'
import type { BuildingSpec } from './types.ts'

const AT = { x: 0, y: 0, z: 0, side: 'n' } as const
const RADIUS = 0.4
const STEP = 0.1

/** Loot spots a player walking in through the front door cannot reach. */
function unreachable(spec: BuildingSpec) {
  const colliders = createBuildingColliders(spec, AT, true).filter(
    (c) => c.miny < 1.78 && c.kind !== 'roof',
  )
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
  // A chest is taken from within a metre.
  return spec.interior!.loot.filter(({ u, v }) => {
    return ![...seen].some((cell) => {
      const [i, j] = cell.split(',').map(Number)
      return (
        Math.hypot(i * STEP - u * spec.width, j * STEP - v * spec.depth) < 1
      )
    })
  })
}

describe('enterable buildings', () => {
  const enterable = Object.values(BUILDING_SPECS).filter((s) => s.interior)

  it.each(enterable)('$id: no furniture cuts a room off', (spec) => {
    expect(unreachable(spec)).toEqual([])
  })
})
