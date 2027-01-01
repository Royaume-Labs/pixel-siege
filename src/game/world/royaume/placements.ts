/*
 * Where every building and object stands: `[model, x, z, quarter turns, yaw]`. At
 * turn 0 a model faces south, then east, north and west. `yaw`, in radians, leaves
 * a wreck askew; a building has none. Each sector has its own file.
 */
import { CITY, CITY_CLUTTER } from "@/game/world/royaume/sectors/city"
import { MILITARY, MILITARY_CLUTTER } from "@/game/world/royaume/sectors/garrison"
import { KINGDOM, KINGDOM_CLUTTER } from "@/game/world/royaume/sectors/kingdom"
import { MARKET, MARKET_CLUTTER } from "@/game/world/royaume/sectors/market"
import { OUTSKIRTS } from "@/game/world/royaume/sectors/outskirts"
import { STREET_PLACEMENTS } from "@/game/world/royaume/streets"

export type Placement = readonly [model: string, x: number, z: number, turn: number, yaw?: number]
/** A stain on the ground: `[kind, x, z, width, depth, yaw]`, laid at the height of the floor. */
export type Mark = readonly [kind: MarkKind, x: number, z: number, w: number, d: number, yaw: number]
/** The cells of the atlas of marks, in order. The same list is in `tools/environment/models/kit.py`. */
export const MARK_KINDS = [
  "pool",
  "smear",
  "splash",
  "hand",
  "soot",
  "puddle",
  "tyres",
  "cracks",
  "papers",
  "oil",
  "shards",
  "dirt",
  "cross",
  "arrow",
  "rubbish",
  "stripes",
] as const
export type MarkKind = (typeof MARK_KINDS)[number]
/** Someone on the ground: `[x, z, yaw, pose]`. 0 lies on the back, 1 on the front. */
export type Body = readonly [x: number, z: number, yaw: number, pose: number]

export const CLUTTER: Record<string, readonly string[]> = { "1": MARKET_CLUTTER, "2": CITY_CLUTTER, "3": MILITARY_CLUTTER, "4": KINGDOM_CLUTTER }

export const PLACEMENTS: readonly Placement[] = [...MARKET, ...CITY, ...MILITARY, ...KINGDOM, ...STREET_PLACEMENTS]
/** Set down after the rest, as near as they fit to the place they ask for. */
export const LOOSE = OUTSKIRTS
