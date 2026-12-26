/*
 * The forest around the walls: where every tree stands. What a species looks
 * like belongs to the renderer.
 */
import { draws } from './builder.ts'
import { HALF, inCity, isWater, PLAY, sceneryHeight } from './ground.ts'

export interface Tree {
  species: number
  size: number
  x: number
  y: number
  z: number
  scale: number
  /** Quarter turns. */
  turn: number
  /** Too far to be worth its full shape. */
  far: boolean
}

/** Species of each part of the forest, then of its undergrowth. */
const MIXES = [
  [0, 16, 17, 2, 24, 0, 18],
  [4, 5, 6, 23, 22, 5, 4],
  [0, 1, 16, 7, 20, 19, 18],
  [10, 11, 3, 2, 21, 0, 17],
  [5, 6, 22, 14, 23, 24, 8],
  [1, 16, 23, 25, 9, 20],
] as const
const UNDERGROWTH = [15, 15, 26, 27, 27, 26, 25, 28, 29, 8] as const
/** Edge of the woods, thick forest, then the far ring. */
const RINGS = [
  [0, 180, 9],
  [180, 420, 17],
  [420, Infinity, 30],
] as const

const beyondWalls = (x: number, z: number) =>
  Math.max(Math.abs(x), Math.abs(z)) - PLAY

export function plantForest(): Tree[] {
  const trees: Tree[] = []
  const r = draws(77)
  const add = (
    species: number,
    size: number,
    x: number,
    y: number,
    z: number,
    scale: number,
    far = false,
  ) => trees.push({ species, size, x, y, z, scale, far, turn: r.int(0, 3) })

  for (const [ring, [from, to, step]] of RINGS.entries()) {
    for (let gx = -HALF + 5; gx < HALF - 5; gx += step) {
      for (let gz = -HALF + 5; gz < HALF - 5; gz += step) {
        const x = gx + r.range(-step / 2.4, step / 2.4)
        const z = gz + r.range(-step / 2.4, step / 2.4)
        const d = beyondWalls(x, z)
        if (d < from || d >= to || inCity(x, z, 16) || isWater(x, z)) continue
        const y = sceneryHeight(x, z)
        if (y > 100) continue
        // The road to the south stays open.
        if (Math.abs(x) < 9 && z > 700 && z < 1500) continue
        const mix =
          MIXES[
            Math.abs(
              Math.floor(Math.sin(x / 230) * 1.7 + Math.cos(z / 310) * 1.9 + 8),
            ) % MIXES.length
          ]!
        const species = y > 55 ? r.pick([5, 6, 4, 22, 23]) : r.pick(mix)
        const q = r()
        const size = q < 0.18 ? 0 : q < 0.48 ? 1 : q < 0.84 ? 2 : 3
        add(species, size, x, y, z, r.range(0.85, 1.2), ring === 2)
        if (ring === 0) {
          add(
            r.pick(UNDERGROWTH),
            r.int(0, 2),
            x + r.range(-3, 3),
            y,
            z + r.range(-3, 3),
            r.range(0.8, 1.3),
          )
        }
      }
    }
  }
  return trees
}
