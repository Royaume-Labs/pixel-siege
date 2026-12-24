import { Collider } from '../collision/collider.ts'
import { PIECE_BOUNDS } from './interiors/plan.ts'
import type { BuildingSpec, Point, Side } from './types.ts'
import { STEPS } from './roads.ts'

export const WALL_THICKNESS = 0.3
/** Clear width and height of every doorway (the player is 0.8 m by 1.78 m). */
export const DOOR_WIDTH = 1.4
export const DOOR_HEIGHT = 2.4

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

/** Walls of the rooms, as local `[u0, u1, v0, v1]` rectangles. */
export function partitionWalls(spec: BuildingSpec) {
  const t = WALL_THICKNESS
  const walls: [number, number, number, number][] = []
  for (const partition of spec.interior!.partitions) {
    const { axis, at, doors } = partition
    const along = axis === 'u'
    const end = partition.to ?? (along ? spec.width : spec.depth) - t
    const thick = [at - t / 2, at + t / 2] as const
    const wall = (from: number, to: number) => {
      if (to - from < 0.1) return
      walls.push(along ? [from, to, ...thick] : [...thick, from, to])
    }
    let from = partition.from ?? t
    for (const door of doors) {
      wall(from, door - DOOR_WIDTH / 2)
      from = door + DOOR_WIDTH / 2
    }
    wall(from, end)
  }
  return walls
}

/** Ceiling of a tall building: the rooms are not as high as the front. */
const CEILING_HEIGHT = 3.8

/** Height of the rooms: under the ceiling, above the tallest piece. */
export function roomHeight(spec: BuildingSpec): number {
  const tallest = Math.max(
    ...spec.interior!.pieces.map((piece) => {
      const [, y0, , , y1] = PIECE_BOUNDS[piece.model].box
      return piece.y + y1 - y0
    }),
  )
  const ceiling = Math.max(CEILING_HEIGHT, tallest + 0.1)
  // No room for a false ceiling: the roof is the ceiling.
  return spec.height > ceiling + 1 ? ceiling : spec.height
}

/** Yaw of a front that faces that side, in quarter turns. */
const QUARTER: Record<Side, number> = { n: 0, w: 1, s: 2, e: 3 }

/** Turns a model offset by quarter turns around the vertical axis. */
function turned(x: number, z: number, turn: number): [number, number] {
  if (turn === 1) return [z, -x]
  if (turn === 2) return [-x, -z]
  if (turn === 3) return [-z, x]
  return [x, z]
}

export interface Furnishing {
  model: string
  /** Where the origin of the model goes, and its turn. */
  x: number
  y: number
  z: number
  yaw: number
  /** How many `furniture` colliders are its own, in order. */
  solids: number
}

/**
 * The scene of a building: what is drawn and what of it blocks. A ruined one
 * keeps what stood on the floor under its broken walls.
 */
export function furnishBuilding(
  spec: BuildingSpec,
  at: Placement,
  ruined = false,
): { furnishings: Furnishing[]; colliders: Collider[] } {
  const { point } = localFrame(spec, at)
  const furnishings: Furnishing[] = []
  const colliders: Collider[] = []
  for (const piece of spec.interior!.pieces) {
    if (ruined && piece.y > 0) continue
    const bounds = PIECE_BOUNDS[piece.model]
    const [x0, y0, z0, x1, , z1] = bounds.box
    const quarter = (QUARTER[at.side] + piece.turn) % 4
    const [cx, cz] = turned((x0 + x1) / 2, (z0 + z1) / 2, quarter)
    const centre = point(piece.u, piece.v)
    const origin = {
      x: centre.x - cx,
      y: at.y + piece.y - y0,
      z: centre.z - cz,
    }
    const solids = piece.solid ? (bounds.solids ?? [bounds.box]) : []
    for (const [ax, ay, az, bx, by, bz] of solids) {
      const [px, pz] = turned(ax, az, quarter)
      const [qx, qz] = turned(bx, bz, quarter)
      colliders.push(
        new Collider({
          minx: origin.x + Math.min(px, qx),
          maxx: origin.x + Math.max(px, qx),
          miny: origin.y + ay,
          maxy: origin.y + by,
          minz: origin.z + Math.min(pz, qz),
          maxz: origin.z + Math.max(pz, qz),
          kind: 'furniture',
          map: false,
        }),
      )
    }
    furnishings.push({
      model: piece.model,
      ...origin,
      yaw: (quarter * Math.PI) / 2,
      solids: solids.length,
    })
  }
  return { furnishings, colliders }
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
 * boarded door; an open one is a shell with a doorway and rooms. What stands
 * in them comes from `furnishBuilding`.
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
  const ceiling = roomHeight(spec)
  if (ceiling < h) {
    colliders.push(
      box([t, w - t], [t, d - t], [ceiling, ceiling + ROOF_THICKNESS], 'roof'),
    )
  }
  for (const [u0, u1, v0, v1] of partitionWalls(spec)) {
    colliders.push(box([u0, u1], [v0, v1], [0, h], 'wall'))
  }
  return colliders
}
