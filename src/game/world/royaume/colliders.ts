/* What stops a body, read off the plan. */
import { MODELS, type ModelName } from '../../data/kingdom-map.ts'
import { DAIS, HILL, RAMP } from './ground.ts'
import type { Prop } from './plan.ts'

export interface Solid {
  minx: number
  maxx: number
  miny: number
  maxy: number
  minz: number
  maxz: number
}

/** Models one walks through or under, whatever their size. */
const OPEN = new Set<ModelName>([
  'bunting_garland',
  'catwalk_bridge',
  'checkpoint_gate_a3',
  'clothes_line',
  'festival_arch',
  'iron_gate',
  'litter_papers',
  'market_hall',
  'platform_canopy',
  'rail_track',
  'razor_wire',
  'stone_steps',
  // Its steps are ground; only the chair below stops a body.
  'throne_dais',
] as ModelName[])
/** Half width of the way through a building. */
const PASSAGES: Partial<Record<string, number>> = {
  arch_house: 2.2,
  castle_gatehouse: 5,
}
/** Trees only stop a body at their trunk. */
const TRUNKS = new Set(['dead_tree', 'red_tree'])
/** Walls are thin but still stop a body. */
const WALLS = new Set(['chainlink_fence', 'iron_fence', 'palisade'])
/** Lower or narrower than this, a model is stepped over or brushed past. */
const MIN_HEIGHT = 0.9
const MIN_SIDE = 0.45
/** Eaves and awnings stick out further than the walls. */
const EAVES = 0.3

/** The boxes of each placement that stop a body. */
export function propBoxes(props: readonly Prop[]): Solid[] {
  return props.flatMap(({ name, x, y, z, turn, scale }) => {
    let [x0, x1, height, z0, z1]: number[] = [...MODELS[name]]
    if (OPEN.has(name)) return []
    const low = height! * scale < MIN_HEIGHT
    const thin = Math.min(x1! - x0!, z1! - z0!) * scale < MIN_SIDE
    if (low || (thin && !WALLS.has(name))) return []
    if (TRUNKS.has(name)) [x0, x1, z0, z1] = [-0.4, 0.4, -0.4, 0.4]
    else if (Math.min(x1! - x0!, z1! - z0!) > 4) {
      ;[x0, x1, z0, z1] = [x0! + EAVES, x1! - EAVES, z0! + EAVES, z1! - EAVES]
    }
    const passage = PASSAGES[name]
    const parts = passage
      ? [
          [x0!, -passage, z0!, z1!],
          [passage, x1!, z0!, z1!],
        ]
      : [[x0!, x1!, z0!, z1!]]
    return parts.map((part) => {
      let [a, b, c, d] = part as [number, number, number, number]
      for (let k = 0; k < turn; k++) [a, b, c, d] = [c, d, -b, -a]
      return {
        minx: x + a * scale,
        maxx: x + b * scale,
        miny: y,
        maxy: y + height! * scale,
        minz: z + c * scale,
        maxz: z + d * scale,
      }
    })
  })
}

/** The cliffs of the castle hill and of its ramp, and the back of the throne. */
export function reliefBoxes(): Solid[] {
  const box = (
    minx: number,
    maxx: number,
    minz: number,
    maxz: number,
    maxy: number,
    miny = 0,
  ): Solid => ({ minx, maxx, miny, maxy, minz, maxz })
  const { minx, maxx, minz, maxz, h } = HILL
  const boxes = [
    box(minx - 1, maxx + 1, minz - 1, minz, h),
    box(minx - 1, minx, minz, maxz, h),
    box(maxx, maxx + 1, minz, maxz, h),
    box(minx, -RAMP.half, maxz, maxz + 1, h),
    box(RAMP.half, maxx, maxz, maxz + 1, h),
    box(DAIS.x - 2, DAIS.x + 2, DAIS.z - 5.2, DAIS.z - 4.4, h + 8, h),
  ]
  const length = RAMP.foot - RAMP.top
  for (let at = 0; at < length; at += 4) {
    const top = h * (1 - at / length) - 2
    if (top <= 0.5) continue
    for (const side of [-1, 1]) {
      const inner = side * RAMP.half
      const outer = side * (RAMP.half + 1)
      boxes.push(
        box(
          Math.min(inner, outer),
          Math.max(inner, outer),
          RAMP.top + at,
          RAMP.top + at + 4,
          top,
        ),
      )
    }
  }
  return boxes
}
