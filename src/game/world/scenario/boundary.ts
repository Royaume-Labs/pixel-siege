import { Collider } from '../collision/collider.ts'
import { HALF_EXTENT } from './bounds.ts'
import type { Point } from './types.ts'

/*
 * The edge of a map: a force dome over a square with rounded corners. The
 * renderer widens its dome to this same outline, so what stops the player is
 * what is seen.
 */

/** Higher is squarer: the stations near the edges must stay inside. */
const SQUARENESS = 8
const SEGMENTS = 2520
const THICKNESS = 2

/** Point of the outline at parameter `angle`. */
export function outline(angle: number): Point {
  const bend = (value: number) =>
    Math.sign(value) * Math.abs(value) ** (2 / SQUARENESS)
  return {
    x: bend(Math.cos(angle)) * HALF_EXTENT,
    z: bend(Math.sin(angle)) * HALF_EXTENT,
  }
}

/** Distance from the centre to the outline on the ground, at a polar angle. */
export function outlineRadius(polar: number): number {
  const sum =
    Math.abs(Math.cos(polar)) ** SQUARENESS +
    Math.abs(Math.sin(polar)) ** SQUARENESS
  return HALF_EXTENT / sum ** (1 / SQUARENESS)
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
