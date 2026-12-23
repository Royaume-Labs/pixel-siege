import { Collider } from '../collision/collider.ts'
import { CAR_FLOOR, CAR_HALF_WIDTH } from './rail.ts'
import type { TrainCar } from './types.ts'

/*
 * One shuttle train: a locomotive and two wagons. Its position is a pure
 * function of the run time, so every machine agrees on it.
 */

export const CAR_LENGTH = 7.6
const CAR_SPACING = 8
const WALL = 0.15
const DOOR_WIDTH = 1.4
/** Height of the walls above the car floor. */
const CABIN_HEIGHT = 2.4

export const DWELL_SECONDS = 10
const ACCELERATION = 1.5
const MAX_SPEED = 20

export interface TrainState {
  /** Centre of the train along the line. */
  x: number
  /** True while it waits at a station with its doors open. */
  stopped: boolean
}

/** Seconds needed to cover `distance` from rest to rest. */
export function tripSeconds(distance: number): number {
  const ramp = MAX_SPEED ** 2 / ACCELERATION
  return distance >= ramp
    ? MAX_SPEED / ACCELERATION + distance / MAX_SPEED
    : 2 * Math.sqrt(distance / ACCELERATION)
}

/** Distance covered `time` seconds into a trip: accelerate, cruise, brake. */
function travelled(time: number, distance: number): number {
  const total = tripSeconds(distance)
  const ramp = Math.min(MAX_SPEED / ACCELERATION, total / 2)
  const rising = (t: number) => (ACCELERATION * t * t) / 2
  if (time < ramp) return rising(time)
  if (time > total - ramp) return distance - rising(total - time)
  return rising(ramp) + (time - ramp) * ACCELERATION * ramp
}

/** Where the shuttle is: it waits at `from`, runs to `to`, waits, returns. */
export function trainState(time: number, from: number, to: number): TrainState {
  const distance = Math.abs(to - from)
  const leg = DWELL_SECONDS + tripSeconds(distance)
  let t = time % (leg * 2)
  const returning = t >= leg
  if (returning) t -= leg
  const [start, end] = returning ? [to, from] : [from, to]
  if (t < DWELL_SECONDS) return { x: start, stopped: true }
  const done = travelled(t - DWELL_SECONDS, distance)
  return { x: start + Math.sign(end - start) * done, stopped: false }
}

export const CARS: readonly TrainCar['kind'][] = [
  'locomotive',
  'wagon',
  'wagon',
]

/** Offset of a car from the centre of the train. */
export const carOffset = (index: number) =>
  (index - (CARS.length - 1) / 2) * CAR_SPACING

/**
 * Colliders of one car centred on `x`, `z`, its bed at `y`. A wagon is a hollow
 * shell with a door on the platform `side`, open while the train is created at
 * its first stop, and a crate to hide behind.
 */
export function carColliders(
  kind: TrainCar['kind'],
  x: number,
  y: number,
  z: number,
  side: 1 | -1,
): Collider[] {
  const half = CAR_LENGTH / 2
  const box = (
    [x0, x1]: [number, number],
    [y0, y1]: [number, number],
    [z0, z1]: [number, number],
    name: string,
    alive = true,
  ) =>
    new Collider({
      minx: x + x0,
      maxx: x + x1,
      miny: y + y0,
      maxy: y + y1,
      minz: z + Math.min(z0, z1),
      maxz: z + Math.max(z0, z1),
      kind: name,
      map: false,
      alive,
    })
  const width = CAR_HALF_WIDTH
  const top = CAR_FLOOR + CABIN_HEIGHT

  if (kind === 'locomotive') {
    return [box([-half, half], [0.25, top], [-width, width], 'locomotive')]
  }

  const near: [number, number] = [side * (width - WALL), side * width]
  const far: [number, number] = [-side * (width - WALL), -side * width]
  const door = DOOR_WIDTH / 2
  const walls: [number, number] = [CAR_FLOOR, top]
  return [
    box([-half, half], [0.25, CAR_FLOOR], [-width, width], 'train-floor'),
    box([-half, -door], walls, near, 'train'),
    box([door, half], walls, near, 'train'),
    box([-door, door], walls, near, 'train-door', false),
    box([-half, half], walls, far, 'train'),
    box([-half, -half + WALL], walls, [-width + WALL, width - WALL], 'train'),
    box([half - WALL, half], walls, [-width + WALL, width - WALL], 'train'),
    box([-half, half], [top, top + 0.2], [-width, width], 'train-roof'),
    box(
      [half - 2, half - 0.8],
      [CAR_FLOOR, CAR_FLOOR + 1.2],
      [far[0] + side * WALL, far[0] + side * (WALL + 1)],
      'train-crate',
    ),
  ]
}
