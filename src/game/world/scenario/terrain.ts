import { hashSeed } from '../../core/rng.ts'
import { GROUND_BASE, HALF_EXTENT } from './bounds.ts'
import { CELL_SIZE, STEPS, cellCentre, cellKey } from './roads.ts'
import type { RoadPiece } from './types.ts'

/** Distance between two terrain vertices, in metres. */
export const VERTEX_SPACING = 2
/** Vertices per side of the heightfield. */
export const VERTEX_COUNT = (HALF_EXTENT * 2) / VERTEX_SPACING + 1
/** Height of the relief above `GROUND_BASE`. */
export const MAX_RELIEF = 8

const SMOOTHING_PASSES = 6
/** Road heights need more passes to meet a pinned level crossing gently. */
const ROAD_SMOOTHING_PASSES = 24
const VERTICES_PER_CELL = CELL_SIZE / VERTEX_SPACING

/** Deepest that craters, however many overlap, dig under the natural ground. */
export const MAX_CRATER_DEPTH = 1

/** A flattened rectangle of ground, in world coordinates. */
export interface Pad {
  minx: number
  maxx: number
  minz: number
  maxz: number
  height: number
}

/** Lattice values already hashed, per seed then scale. */
const lattice = new Map<string, Map<number, Map<number, number>>>()

function latticeFor(seed: string, scale: number): Map<number, number> {
  let scales = lattice.get(seed)
  if (!scales) {
    if (lattice.size > 64) lattice.clear()
    lattice.set(seed, (scales = new Map()))
  }
  let values = scales.get(scale)
  if (!values) scales.set(scale, (values = new Map()))
  return values
}

/** Smooth value noise in [0, 1], fully determined by the seed and position. */
export function noise(
  seed: string,
  x: number,
  z: number,
  scale: number,
): number {
  const gx = Math.floor(x / scale)
  const gz = Math.floor(z / scale)
  const ease = (t: number) => t * t * (3 - 2 * t)
  const tx = ease(x / scale - gx)
  const tz = ease(z / scale - gz)
  // Thousands of vertices share a lattice point: hash each one once. The key
  // is a number, so that a lookup allocates nothing.
  const values = latticeFor(seed, scale)
  const value = (i: number, j: number) => {
    const key = i * 65536 + j
    let cached = values.get(key)
    if (cached === undefined) {
      cached = hashSeed(`${seed}:${scale}:${i}:${j}`) / 0xffffffff
      values.set(key, cached)
    }
    return cached
  }
  const top = value(gx, gz) * (1 - tx) + value(gx + 1, gz) * tx
  const bottom = value(gx, gz + 1) * (1 - tx) + value(gx + 1, gz + 1) * tx
  return top * (1 - tz) + bottom * tz
}

const hills = (seed: string, x: number, z: number) =>
  GROUND_BASE +
  noise(seed, x, z, 140) * (MAX_RELIEF - 3) +
  noise(seed, x, z, 40) * 2

const naturalHeight = (seed: string, x: number, z: number) =>
  hills(seed, x, z) + noise(seed, x, z, 16)

/** Gentle height of every road cell: the relief, averaged along the network. */
export function roadHeights(
  seed: string,
  roads: readonly RoadPiece[],
  pinned: ReadonlyMap<number, number> = new Map(),
): Map<number, number> {
  let heights = new Map(
    roads.map((road) => {
      const key = cellKey(road.i, road.j)
      return [key, pinned.get(key) ?? hills(seed, road.x, road.z)]
    }),
  )
  for (let pass = 0; pass < ROAD_SMOOTHING_PASSES; pass++) {
    heights = new Map(
      roads.map((road) => {
        const own = heights.get(cellKey(road.i, road.j))!
        let sum = own
        let count = 1
        for (const [di, dj] of Object.values(STEPS)) {
          const next = heights.get(cellKey(road.i + di, road.j + dj))
          if (next !== undefined) {
            sum += next
            count += 1
          }
        }
        const key = cellKey(road.i, road.j)
        return [key, pinned.get(key) ?? sum / count]
      }),
    )
  }
  return heights
}

export class Terrain {
  readonly heights: Float32Array

  /** Heights before the first crater, by vertex index. */
  #dug = new Map<number, number>()

  constructor(heights: Float32Array) {
    this.heights = heights
  }

  /**
   * Scoop a bowl out of the ground, sparing the vertices `keep` holds.
   * @returns False when nothing moved.
   */
  dig(
    x: number,
    z: number,
    radius: number,
    depth: number,
    keep: (x: number, z: number, height: number) => boolean,
  ): boolean {
    const vertex = (at: number) => (at + HALF_EXTENT) / VERTEX_SPACING
    const clamp = (value: number) =>
      Math.min(VERTEX_COUNT - 1, Math.max(0, value))
    let moved = false
    for (
      let iz = clamp(Math.ceil(vertex(z - radius)));
      iz <= clamp(Math.floor(vertex(z + radius)));
      iz++
    ) {
      for (
        let ix = clamp(Math.ceil(vertex(x - radius)));
        ix <= clamp(Math.floor(vertex(x + radius)));
        ix++
      ) {
        const vx = ix * VERTEX_SPACING - HALF_EXTENT
        const vz = iz * VERTEX_SPACING - HALF_EXTENT
        const share = Math.hypot(vx - x, vz - z) / radius
        const index = iz * VERTEX_COUNT + ix
        const height = this.heights[index]
        if (share >= 1 || keep(vx, vz, height)) continue
        const natural = this.#dug.get(index) ?? height
        const target = Math.max(
          natural - MAX_CRATER_DEPTH,
          height - depth * (1 - share * share),
        )
        if (target >= height) continue
        this.#dug.set(index, natural)
        this.heights[index] = target
        moved = true
      }
    }
    return moved
  }

  /** Fill every crater, for a new run on the same map. */
  restore() {
    for (const [index, height] of this.#dug) this.heights[index] = height
    this.#dug.clear()
  }

  vertex(ix: number, iz: number): number {
    return this.heights[iz * VERTEX_COUNT + ix]
  }

  /** Ground height, on the same two triangles per quad the renderer draws. */
  heightAt(x: number, z: number): number {
    const last = VERTEX_COUNT - 1
    const clamp = (value: number) => Math.min(last, Math.max(0, value))
    const u = clamp((x + HALF_EXTENT) / VERTEX_SPACING)
    const v = clamp((z + HALF_EXTENT) / VERTEX_SPACING)
    const ix = Math.min(last - 1, Math.floor(u))
    const iz = Math.min(last - 1, Math.floor(v))
    const fx = u - ix
    const fz = v - iz
    const b = this.vertex(ix + 1, iz)
    const c = this.vertex(ix, iz + 1)
    if (fx + fz <= 1) {
      const a = this.vertex(ix, iz)
      return a + (b - a) * fx + (c - a) * fz
    }
    const d = this.vertex(ix + 1, iz + 1)
    return d + (c - d) * (1 - fx) + (b - d) * (1 - fz)
  }
}

/**
 * Relief flattened under roads and building pads, then relaxed everywhere else
 * so the slopes join them without cliffs.
 */
export function createTerrain(
  seed: string,
  roads: readonly RoadPiece[],
  heights: ReadonlyMap<number, number>,
  pads: readonly Pad[],
): Terrain {
  const size = VERTEX_COUNT * VERTEX_COUNT
  const field = new Float32Array(size)
  const sum = new Float32Array(size)
  const count = new Uint8Array(size)
  const coordinate = (index: number) => -HALF_EXTENT + index * VERTEX_SPACING

  for (let iz = 0; iz < VERTEX_COUNT; iz++) {
    for (let ix = 0; ix < VERTEX_COUNT; ix++) {
      field[iz * VERTEX_COUNT + ix] = naturalHeight(
        seed,
        coordinate(ix),
        coordinate(iz),
      )
    }
  }

  // Vertices shared by two road cells take their average: a ramp.
  for (const road of roads) {
    const height = heights.get(cellKey(road.i, road.j))!
    const startX =
      (cellCentre(road.i) - CELL_SIZE / 2 + HALF_EXTENT) / VERTEX_SPACING
    const startZ =
      (cellCentre(road.j) - CELL_SIZE / 2 + HALF_EXTENT) / VERTEX_SPACING
    for (let dz = 0; dz <= VERTICES_PER_CELL; dz++) {
      for (let dx = 0; dx <= VERTICES_PER_CELL; dx++) {
        const index = (startZ + dz) * VERTEX_COUNT + startX + dx
        sum[index] += height
        count[index] += 1
      }
    }
  }
  const fixed = new Uint8Array(size)
  for (let index = 0; index < size; index++) {
    if (count[index] === 0) continue
    field[index] = sum[index] / count[index]
    fixed[index] = 1
  }

  const toIndex = (value: number) => (value + HALF_EXTENT) / VERTEX_SPACING
  for (const pad of pads) {
    for (
      let iz = Math.floor(toIndex(pad.minz));
      iz <= Math.ceil(toIndex(pad.maxz));
      iz++
    ) {
      for (
        let ix = Math.floor(toIndex(pad.minx));
        ix <= Math.ceil(toIndex(pad.maxx));
        ix++
      ) {
        field[iz * VERTEX_COUNT + ix] = pad.height
        fixed[iz * VERTEX_COUNT + ix] = 1
      }
    }
  }

  for (let pass = 0; pass < SMOOTHING_PASSES; pass++) {
    const previous = field.slice()
    for (let iz = 1; iz < VERTEX_COUNT - 1; iz++) {
      for (let ix = 1; ix < VERTEX_COUNT - 1; ix++) {
        const index = iz * VERTEX_COUNT + ix
        if (fixed[index]) continue
        field[index] =
          (previous[index - 1] +
            previous[index + 1] +
            previous[index - VERTEX_COUNT] +
            previous[index + VERTEX_COUNT]) /
          4
      }
    }
  }

  return new Terrain(field)
}
