/*
 * How an interior is written: in metres, `u` along the front from the left
 * corner and `v` from the front to the back. A piece is put where the plan
 * says, at the size its model was made, so a plan is a scene and not a draw.
 */
import BOUNDS from '../../../data/model-bounds.json' with { type: 'json' }

export const PIECE_BOUNDS = BOUNDS as unknown as Record<
  string,
  { box: number[]; solids?: number[][] }
>

/** Quarter turns: 0 faces the front, 1 the left, 2 the back, 3 the right. */
export type Turn = 0 | 1 | 2 | 3

export interface Piece {
  /** `<category>/<slug>` of the environment manifest. */
  model: string
  /** Centre of the footprint. */
  u: number
  v: number
  turn: Turn
  /** Height of its underside above the floor. */
  y: number
  /** The player and the enemies walk into it. */
  solid: boolean
}

/** A wall along `u` or `v`, with a doorway centred on each of `doors`. */
export interface Partition {
  axis: 'u' | 'v'
  at: number
  doors: readonly number[]
  /** Where it starts and ends along its axis: the outer walls if absent. */
  from?: number
  to?: number
}

export interface InteriorPlan {
  partitions: readonly Partition[]
  pieces: readonly Piece[]
  /** Where the chests stand. */
  loot: readonly { u: number; v: number }[]
}

const FOLDERS = {
  ground: '06-vegetation-ground-cover',
  aircraft: '09-vehicles-military',
  vehicles: '10-vehicles-civilian',
  props: '17-environment-props',
  furniture: '13-furniture',
  industry: '14-industrial-equipment',
  military: '15-military-props',
  medical: '23-hospital-medical',
  garage: '24-automotive-garage-service',
  retail: '25-retail-commercial',
  leisure: '26-restaurant-hotel-entertainment',
  civic: '27-education-civic-religious',
  transport: '28-transport-hubs',
  farm: '30-farm-agriculture',
  rooms: '04-interiors',
} as const

/** `'furniture:sofa'` to the id of the model. */
export function modelId(name: string): string {
  const [folder, slug] = name.split(':')
  const id = `${FOLDERS[folder as keyof typeof FOLDERS]}/${slug}`
  if (!PIECE_BOUNDS[id]) throw new Error(`No model "${name}"`)
  return id
}

/** Footprint of a model once turned: along `u`, then along `v`. */
export function footprint(model: string, turn: Turn): [number, number] {
  const [x0, , z0, x1, , z1] = PIECE_BOUNDS[model].box
  return turn % 2 ? [z1 - z0, x1 - x0] : [x1 - x0, z1 - z0]
}

/** What lies flat is walked over. */
const FLAT = 0.2

export interface PieceOptions {
  y?: number
  solid?: boolean
}

export function at(
  name: string,
  u: number,
  v: number,
  turn: Turn = 0,
  { y = 0, solid }: PieceOptions = {},
): Piece {
  const model = modelId(name)
  const [, y0, , , y1] = PIECE_BOUNDS[model].box
  return {
    model,
    u,
    v,
    turn,
    y,
    solid: solid ?? (y === 0 && y1 - y0 > FLAT),
  }
}

/**
 * The inner faces of a room. `back`, `front`, `left` and `right` put a piece
 * against that wall, facing into the room.
 */
export function room(u0: number, u1: number, v0: number, v1: number) {
  const against = (
    name: string,
    turn: Turn,
    options: PieceOptions | undefined,
    spot: (width: number, depth: number) => [number, number],
  ) => {
    const [width, depth] = footprint(modelId(name), turn)
    return at(name, ...spot(width, depth), turn, options)
  }
  return {
    back: (name: string, u: number, options?: PieceOptions) =>
      against(name, 0, options, (_, d) => [u, v1 - d / 2]),
    front: (name: string, u: number, options?: PieceOptions) =>
      against(name, 2, options, (_, d) => [u, v0 + d / 2]),
    left: (name: string, v: number, options?: PieceOptions) =>
      against(name, 3, options, (w) => [u0 + w / 2, v]),
    right: (name: string, v: number, options?: PieceOptions) =>
      against(name, 1, options, (w) => [u1 - w / 2, v]),
  }
}
