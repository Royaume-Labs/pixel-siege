/* What stops a body, read off the plan. */
import type { Box } from './builder.ts'
import { PLAY } from './ground.ts'

/** Surfaces one walks through. */
const HOLLOW = new Set(['blood', 'smoke', 'ember', 'flag', 'road', 'cobble'])
/** Thinner than this is trim: beams, sills, rails. */
const THICKNESS = 0.8
/** Higher than this above the ground, a body passes under. */
const CLEARANCE = 1.5

export function isSolid({ key, x, y, z, w, h, d }: Box) {
  return (
    !HOLLOW.has(key) &&
    Math.min(w, d) >= THICKNESS &&
    h >= THICKNESS &&
    y <= CLEARANCE &&
    Math.abs(x) <= PLAY + 10 &&
    Math.abs(z) <= PLAY + 10
  )
}

const contains = (a: Box, b: Box) =>
  a !== b &&
  a.x - a.w / 2 <= b.x - b.w / 2 &&
  a.x + a.w / 2 >= b.x + b.w / 2 &&
  a.z - a.d / 2 <= b.z - b.d / 2 &&
  a.z + a.d / 2 >= b.z + b.d / 2 &&
  a.y <= b.y &&
  a.y + a.h >= b.y + b.h

/** Boxes that make collisions, leaving out those buried in another. */
export function solidBoxes(boxes: readonly Box[]) {
  const solid = boxes.filter(isSolid)
  const cells = new Map<string, Box[]>()
  const cell = (box: Box) =>
    `${Math.floor(box.x / 24)},${Math.floor(box.z / 24)}`
  for (const box of solid) {
    const list = cells.get(cell(box))
    if (list) list.push(box)
    else cells.set(cell(box), [box])
  }
  return solid.filter(
    (box) => !cells.get(cell(box))!.some((other) => contains(other, box)),
  )
}
