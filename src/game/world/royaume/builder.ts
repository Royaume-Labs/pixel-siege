/*
 * The kingdom is made of boxes. The plan writes them here, pure data: the
 * collisions and the renderer both read it.
 */
import { SeededRandom } from '../../core/rng.ts'
import type { DecorName } from '../../data/kingdom-decor.ts'

export interface Box {
  /** Surface: stone, timber, lamp… */
  key: string
  /** Centre on the ground plane, `y` at the bottom. */
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  /** Metres one repetition of the texture covers. */
  tile: number
}

/** Position and size of a halo, or of the pool of light under a lamp. */
export type Light = readonly [x: number, y: number, z: number, size: number]

export class Builder {
  readonly boxes: Box[] = []
  readonly glows: Light[] = []
  readonly pools: Light[] = []
  readonly props: Prop[] = []

  put(name: DecorName, x: number, z: number, turn = 0, scale = 1, y = 0) {
    this.props.push({ name, x, y, z, turn: turn & 3, scale })
  }

  box(
    key: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tile = 2,
  ) {
    this.boxes.push({ key, x, y, z, w, h, d, tile })
  }

  glow(x: number, y: number, z: number, size: number) {
    this.glows.push([x, y, z, size])
  }

  pool(x: number, y: number, z: number, size: number) {
    this.pools.push([x, y, z, size])
  }
}

/** A decor model standing in the town. */
export interface Prop {
  name: DecorName
  x: number
  y: number
  z: number
  /** Quarter turns; at 0 the model faces -z. */
  turn: number
  scale: number
}

export interface Draws {
  (): number
  range(min: number, max: number): number
  int(min: number, max: number): number
  pick<T>(list: readonly T[]): T
}

export function draws(seed: number): Draws {
  const rng = new SeededRandom(seed >>> 0)
  const next = () => rng.next()
  const range = (min: number, max: number) => min + next() * (max - min)
  return Object.assign(next, {
    range,
    int: (min: number, max: number) => Math.floor(range(min, max + 1)),
    pick: <T>(list: readonly T[]) => list[Math.floor(next() * list.length)]!,
  })
}
