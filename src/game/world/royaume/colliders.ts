/* What stops a body, read off the plan. */
import { DECOR, type DecorName } from '../../data/kingdom-decor.ts'
import type { Box, Prop } from './builder.ts'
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

/** Props one walks through or under, whatever their size. */
const OPEN = new Set<DecorName>([
  'bunting_garland',
  'catwalk_bridge',
  'checkpoint_gate_a3',
  'clothes_line',
  'festival_arch',
  'iron_gate',
  'litter_papers',
  'platform_canopy',
  'rail_track',
  'razor_wire',
  'stone_steps',
])
/** Trees only stop a body at their trunk. */
const TRUNKS = new Set<DecorName>(['dead_tree', 'red_tree'])
/** Lower or narrower than this, a prop is stepped over or brushed past. */
const MIN_HEIGHT = 0.9
const MIN_SIDE = 0.45
/** Walls are thin but still stop a body. */
const WALLS = new Set<DecorName>(['chainlink_fence', 'iron_fence', 'palisade'])

/** The box of each prop that stops a body. */
export function propBoxes(props: readonly Prop[]) {
  return props.flatMap(({ name, x, y, z, turn, scale }) => {
    const [x0, x1, height, z0, z1] = DECOR[name]
    const low = height * scale < MIN_HEIGHT
    const thin = Math.min(x1 - x0, z1 - z0) * scale < MIN_SIDE
    // Hung on a wall, above the heads.
    const high = y > CLEARANCE && y < 10
    if (OPEN.has(name) || low || high || (thin && !WALLS.has(name))) return []
    let [a, b, c, d] = TRUNKS.has(name)
      ? [-0.4, 0.4, -0.4, 0.4]
      : [x0, x1, z0, z1]
    for (let k = 0; k < turn; k++) [a, b, c, d] = [c, d, -b, -a]
    return [
      {
        minx: x + a * scale,
        maxx: x + b * scale,
        miny: y,
        maxy: y + height * scale,
        minz: z + c * scale,
        maxz: z + d * scale,
      },
    ]
  })
}
