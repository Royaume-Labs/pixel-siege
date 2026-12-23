import { Collider } from '../collision/collider.js'
import type { BuildingSpec, Point, Side } from './types.ts'
import { STEPS } from './roads.ts'

export const WALL_THICKNESS = 0.3
/** Clear width and height of every doorway (the player is 0.8 m by 1.78 m). */
export const DOOR_WIDTH = 1.4
export const DOOR_HEIGHT = 2.4
/** Furniture stays this far out on both sides of a doorway. */
const DOOR_CLEARANCE = 0.9
const BODY_RADIUS = 0.4
/** Grid step of the walkability check. */
const CELL = 0.1

const ROOF_THICKNESS = 0.3
const BOARD_DEPTH = 0.15
/** Depth range of a door leaf inside the front wall. */
const DOOR_LEAF: [number, number] = [0.1, 0.2]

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

/** Local footprint: [u0, u1, v0, v1]. */
type Area = readonly [number, number, number, number]

interface Interior {
  walls: Area[]
  furniture: { rect: Area; height: number }[]
}

const overlaps = (a: Area, b: Area) =>
  a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2]

/** Whether the player can walk from the front door to within 1 m of each. */
function reaches(
  spec: BuildingSpec,
  solids: readonly Area[],
  targets: readonly [number, number][],
): boolean {
  const columns = Math.floor(spec.width / CELL)
  const rows = Math.floor(spec.depth / CELL)
  const blocked = (i: number, j: number) =>
    solids.some(
      ([u0, u1, v0, v1]) =>
        i * CELL > u0 - BODY_RADIUS &&
        i * CELL < u1 + BODY_RADIUS &&
        j * CELL > v0 - BODY_RADIUS &&
        j * CELL < v1 + BODY_RADIUS,
    )
  const seen = new Set<number>()
  const left = new Set(targets)
  const open: [number, number][] = [[Math.round(columns / 2), 0]]
  while (open.length && left.size) {
    const [i, j] = open.pop()!
    const id = j * (columns + 1) + i
    if (i < 0 || i > columns || j < 0 || j > rows) continue
    if (seen.has(id) || blocked(i, j)) continue
    seen.add(id)
    for (const target of left) {
      if (Math.hypot(i * CELL - target[0], j * CELL - target[1]) < 1) {
        left.delete(target)
      }
    }
    open.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1])
  }
  return left.size === 0
}

const interiors = new Map<BuildingSpec, Interior>()

/**
 * Partitions and furniture of a spec. A piece that would stand in a doorway or
 * cut a chest or a room off is left out.
 */
function interiorOf(spec: BuildingSpec): Interior {
  const known = interiors.get(spec)
  if (known) return known
  const { width: w, depth: d } = spec
  const { partitions, furniture, loot } = spec.interior!
  const t = WALL_THICKNESS
  const front = (w - DOOR_WIDTH) / 2
  const walls: Area[] = []
  const clear: Area[] = [[front, front + DOOR_WIDTH, 0, t + DOOR_CLEARANCE]]
  const targets = loot.map(({ u, v }): [number, number] => [u * w, v * d])

  for (const { axis, at, doors } of partitions) {
    const along = axis === 'u'
    const length = along ? w : d
    const across = (along ? d : w) * at
    const reach = [across - DOOR_CLEARANCE, across + DOOR_CLEARANCE] as const
    const thick = [across - t / 2, across + t / 2] as const
    const wall = (from: number, to: number) => {
      if (to - from < 0.1) return
      walls.push(along ? [from, to, ...thick] : [...thick, from, to])
    }
    let from = t
    for (const door of doors) {
      const centre = length * door
      const gap = [centre - DOOR_WIDTH / 2, centre + DOOR_WIDTH / 2] as const
      clear.push(along ? [...gap, ...reach] : [...reach, ...gap])
      for (const side of reach) {
        targets.push(along ? [centre, side] : [side, centre])
      }
      wall(from, gap[0])
      from = gap[1]
    }
    wall(from, length - t)
  }

  const solids: Area[] = [
    [0, front, 0, t],
    [front + DOOR_WIDTH, w, 0, t],
    [0, w, d - t, d],
    [0, t, 0, d],
    [w - t, w, 0, d],
    ...walls,
  ]
  const placed: Interior['furniture'] = []
  for (const piece of furniture) {
    const u = w * piece.u
    const v = d * piece.v
    const rect: Area = [
      u - piece.width / 2,
      u + piece.width / 2,
      v - piece.depth / 2,
      v + piece.depth / 2,
    ]
    if (clear.some((area) => overlaps(rect, area))) continue
    if (!reaches(spec, [...solids, rect], targets)) continue
    solids.push(rect)
    placed.push({ rect, height: piece.height })
  }
  const interior = { walls, furniture: placed }
  interiors.set(spec, interior)
  return interior
}

/** Shut leaf in the front doorway, broken open by a sprinting player. */
export function createDoorCollider(
  spec: BuildingSpec,
  at: Placement,
): Collider {
  const door0 = (spec.width - DOOR_WIDTH) / 2
  return localFrame(spec, at).box(
    [door0, door0 + DOOR_WIDTH],
    DOOR_LEAF,
    [0, DOOR_HEIGHT],
    'door',
  )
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
  const { walls, furniture } = interiorOf(spec)
  for (const [u0, u1, v0, v1] of walls) {
    colliders.push(box([u0, u1], [v0, v1], [0, h], 'wall'))
  }
  for (const { rect, height } of furniture) {
    const [u0, u1, v0, v1] = rect
    colliders.push(box([u0, u1], [v0, v1], [0, height], 'furniture'))
  }
  return colliders
}
