import { Collider } from '../collision/collider.js'
import type { BuildingSpec, Point, Side } from './types.ts'
import { STEPS } from './roads.ts'

export const WALL_THICKNESS = 0.3
/** Clear width and height of every doorway (the player is 0.8 m by 1.78 m). */
export const DOOR_WIDTH = 1.4
export const DOOR_HEIGHT = 2.4

const ROOF_THICKNESS = 0.3
const BOARD_DEPTH = 0.15

export interface Placement {
  /** World centre of the footprint. */
  x: number
  z: number
  /** Floor height, the flattened pad. */
  y: number
  /** Side the front door faces. */
  side: Side
}

/**
 * Local frame of a building: `u` runs along the front from its left corner,
 * `v` goes from the front to the back.
 */
export function localFrame(spec: BuildingSpec, at: Placement) {
  const [fx, fz] = STEPS[at.side]
  const rx = -fz
  const rz = fx
  const point = (u: number, v: number): Point => ({
    x: at.x + rx * (u - spec.width / 2) - fx * (v - spec.depth / 2),
    z: at.z + rz * (u - spec.width / 2) - fz * (v - spec.depth / 2),
  })
  const box = (
    [u0, u1]: [number, number],
    [v0, v1]: [number, number],
    [y0, y1]: [number, number],
    kind: string,
  ) => {
    const a = point(u0, v0)
    const b = point(u1, v1)
    return new Collider({
      minx: Math.min(a.x, b.x),
      maxx: Math.max(a.x, b.x),
      miny: at.y + y0,
      maxy: at.y + y1,
      minz: Math.min(a.z, b.z),
      maxz: Math.max(a.z, b.z),
      kind,
      map: kind === 'wall',
    })
  }
  return { point, box }
}

/**
 * Colliders of a building. A sealed or decorative one is a solid block with a
 * boarded door; an open one is a shell with a doorway, rooms and furniture.
 */
export function createBuildingColliders(
  spec: BuildingSpec,
  at: Placement,
  open: boolean,
): Collider[] {
  const { width: w, depth: d, height: h } = spec
  const { box } = localFrame(spec, at)
  const t = WALL_THICKNESS
  const door0 = (w - DOOR_WIDTH) / 2
  const door1 = door0 + DOOR_WIDTH

  if (!open || spec.interior === null) {
    return [
      box([0, w], [0, d], [0, h], 'wall'),
      box([door0, door1], [-BOARD_DEPTH, 0], [0, DOOR_HEIGHT], 'board'),
    ]
  }

  const colliders = [
    box([0, door0], [0, t], [0, h], 'wall'),
    box([door1, w], [0, t], [0, h], 'wall'),
    box([door0, door1], [0, t], [DOOR_HEIGHT, h], 'wall'),
    box([0, w], [d - t, d], [0, h], 'wall'),
    box([0, t], [t, d - t], [0, h], 'wall'),
    box([w - t, w], [t, d - t], [0, h], 'wall'),
    box([0, w], [0, d], [h, h + ROOF_THICKNESS], 'roof'),
  ]

  for (const { axis, at: fraction, door } of spec.interior.partitions) {
    const length = axis === 'u' ? w : d
    const across = (axis === 'u' ? d : w) * fraction
    const centre = length * door
    const segments: [number, number][] = [
      [t, centre - DOOR_WIDTH / 2],
      [centre + DOOR_WIDTH / 2, length - t],
    ]
    for (const [from, to] of segments) {
      if (to - from < 0.1) continue
      const thick: [number, number] = [across - t / 2, across + t / 2]
      colliders.push(
        axis === 'u'
          ? box([from, to], thick, [0, h], 'wall')
          : box(thick, [from, to], [0, h], 'wall'),
      )
    }
  }

  for (const piece of spec.interior.furniture) {
    const u = w * piece.u
    const v = d * piece.v
    colliders.push(
      box(
        [u - piece.width / 2, u + piece.width / 2],
        [v - piece.depth / 2, v + piece.depth / 2],
        [0, piece.height],
        'furniture',
      ),
    )
  }
  return colliders
}
