import { Collider } from '../collision/collider.js'
import { HALF_EXTENT } from './bounds.ts'
import type { Point } from './types.ts'

/*
 * The edge of a map: a force dome over a square with rounded corners. The
 * renderer lofts this same outline, so what stops the player is what is seen.
 */

/** Higher is squarer: the stations near the edges must stay inside. */
const SQUARENESS = 8
const SEGMENTS = 720
const THICKNESS = 2

/** Point of the outline at `angle`, `scale` 1 being on the ground. */
export function outline(angle: number, scale = 1): Point {
  const bend = (value: number) =>
    Math.sign(value) * Math.abs(value) ** (2 / SQUARENESS)
  return {
    x: bend(Math.cos(angle)) * HALF_EXTENT * scale,
    z: bend(Math.sin(angle)) * HALF_EXTENT * scale,
  }
}

/** Invisible boxes overlapping all along the outline. */
export function boundaryColliders(height: number): Collider[] {
  const step = (Math.PI * 2) / SEGMENTS
  return Array.from({ length: SEGMENTS }, (_, index) => {
    const a = outline(index * step)
    const b = outline((index + 1) * step)
    return new Collider({
      minx: Math.min(a.x, b.x) - THICKNESS / 2,
      maxx: Math.max(a.x, b.x) + THICKNESS / 2,
      miny: 0,
      maxy: height,
      minz: Math.min(a.z, b.z) - THICKNESS / 2,
      maxz: Math.max(a.z, b.z) + THICKNESS / 2,
      kind: 'border',
      map: false,
    })
  })
}
