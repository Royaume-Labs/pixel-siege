/*
 * What the kingdom holds beyond its boxes: the missile launcher, the line of
 * the train and the hill of the castle.
 */
import { Collider } from '../collision/collider.ts'
import type { Train } from '../scenario/types.ts'
import { CASTLE } from './ground.ts'

/** Foot of the launcher, in the extraction base. */
export const KINGDOM_LAUNCHER = Object.freeze({ x: 470, y: 0, z: 448 })

/** From the station to the extraction base, on flat ground. */
export const KINGDOM_TRAIN = Object.freeze({
  from: -45,
  to: 340,
  z: 472.6,
  height: 0,
  side: -1 as const,
  lake: false,
}) satisfies Omit<Train, 'cars'>

/** Ground of the line, which the town plan keeps free. */
export const LINE_CORRIDOR = [-70, 461, 360, 480] as const

/** Half width of the grand staircase of the castle, walls included. */
const STAIRS = 11

/** The hill under the castle: only its staircase leads up. */
export function castleHill() {
  const box = (minx: number, maxx: number, minz: number, maxz: number) =>
    new Collider({
      kind: 'hill',
      minx,
      maxx,
      minz,
      maxz,
      miny: 0,
      maxy: CASTLE.h,
      map: false,
    })
  const back = CASTLE.z - CASTLE.rz
  const front = CASTLE.z + CASTLE.rz
  const side = CASTLE.rx + CASTLE.slope / 2
  const foot = front + CASTLE.slope / 2
  return [
    box(-side, side, back, front),
    box(-side, -STAIRS, front, foot),
    box(STAIRS, side, front, foot),
  ]
}
