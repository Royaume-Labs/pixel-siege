import { Collider } from '../collision/collider.ts'
import { HALF_EXTENT } from './bounds.ts'
import { RAIL_HEIGHT } from './rail.ts'
import { CELL_SIZE, cellKey } from './roads.ts'
import { type Terrain, VERTEX_COUNT, VERTEX_SPACING } from './terrain.ts'
import type { Decor } from './types.ts'

/*
 * The two tunnels of the line. West of the crossings it dips into a lake inside
 * a glass tube; east of them it runs level through a lit covered gallery.
 */

/** How far the line dips under the lake. */
export const DIP = 5
const DIP_FROM = -1052
const DIP_TO = -996
/** Where the banks, the water and the tube start and end. */
export const WATER_FROM = DIP_FROM + 6
export const WATER_TO = DIP_TO - 6
const GALLERY_FROM = 900
const GALLERY_TO = 960
const RAMP = 24
export const WATER_LEVEL = RAIL_HEIGHT - 0.5
/** Half width of the water, across the line. */
export const LAKE_HALF_WIDTH = 12

/** Height of the track bed at `x`. */
export function railHeight(x: number, lake: boolean): number {
  if (!lake) return RAIL_HEIGHT
  const depth = Math.min((x - DIP_FROM) / RAMP, (DIP_TO - x) / RAMP, 1)
  return RAIL_HEIGHT - DIP * Math.max(0, depth)
}

/** Cells the lake covers: nothing is built there. */
export const lakeCells = (row: number): number[] =>
  [93, 94, 95, 96, 97, 98].flatMap((i) =>
    [-2, -1, 0, 1, 2].map((offset) => cellKey(i, row + offset)),
  )

/** Dig the bed, with banks rising to a shore level with the line. */
export function carveLake(terrain: Terrain, railZ: number): void {
  const shore = LAKE_HALF_WIDTH + CELL_SIZE / 2
  for (let iz = 0; iz < VERTEX_COUNT; iz++) {
    const across = Math.abs(iz * VERTEX_SPACING - HALF_EXTENT - railZ)
    if (across > shore) continue
    // 0 along the track bed, 1 at the water's edge and beyond.
    const bank = Math.min(1, Math.max(0, (across - 4) / (LAKE_HALF_WIDTH - 4)))
    for (let ix = 0; ix < VERTEX_COUNT; ix++) {
      const x = ix * VERTEX_SPACING - HALF_EXTENT
      if (x < DIP_FROM || x > DIP_TO) continue
      // The banks stay inside the lake cells; past them only the track is cut.
      if (across > 4 && (x < WATER_FROM || x > WATER_TO)) continue
      const bed = railHeight(x, true)
      terrain.heights[iz * VERTEX_COUNT + ix] = bed + (RAIL_HEIGHT - bed) * bank
    }
  }
}

const SEGMENT = 4
/** Inner half width and inner height of both tunnels: a car fits inside. */
const INNER_HALF = 2.2
const INNER_HEIGHT = 3.8
const SHELL = 0.3

function shell(
  from: number,
  to: number,
  z: number,
  kind: string,
  heightAt: (x: number) => number,
): Collider[] {
  const colliders: Collider[] = []
  for (let x = from; x < to; x += SEGMENT) {
    const low = Math.min(heightAt(x), heightAt(x + SEGMENT))
    const high = Math.max(heightAt(x), heightAt(x + SEGMENT)) + INNER_HEIGHT
    const box = (minz: number, maxz: number, miny: number, map: boolean) =>
      new Collider({
        minx: x,
        maxx: x + SEGMENT,
        miny,
        maxy: high + SHELL,
        minz: z + minz,
        maxz: z + maxz,
        kind,
        map,
      })
    colliders.push(
      box(-INNER_HALF - SHELL, -INNER_HALF, low, true),
      box(INNER_HALF, INNER_HALF + SHELL, low, true),
      box(-INNER_HALF - SHELL, INNER_HALF + SHELL, high, false),
    )
  }
  return colliders
}

export const glassTube = (z: number) =>
  shell(DIP_FROM + 4, DIP_TO - 4, z, 'glass', (x) => railHeight(x, true))

export const gallery = (z: number) =>
  shell(GALLERY_FROM, GALLERY_TO, z, 'tunnel', () => RAIL_HEIGHT)

/** Earth heaped over the gallery, and its lamps. */
export function galleryDecor(z: number): Decor[] {
  const base = RAIL_HEIGHT + INNER_HEIGHT + SHELL
  const outer = INNER_HALF + SHELL
  const earth = (half: number, miny: number, maxy: number): Decor => ({
    kind: 'earth',
    min: [GALLERY_FROM + 1, miny, z - half],
    max: [GALLERY_TO - 1, maxy, z + half],
  })
  const decor: Decor[] = [
    earth(3.8, base, base + 0.7),
    earth(2, base, base + 1.4),
  ]
  for (const side of [-1, 1]) {
    // Banks against the outer face of each wall.
    for (const [out, height] of [
      [0.7, 3],
      [1.4, 1.5],
    ]) {
      const a = z + side * outer
      const b = z + side * (outer + out)
      decor.push({
        kind: 'earth',
        min: [GALLERY_FROM + 1, RAIL_HEIGHT, Math.min(a, b)],
        max: [GALLERY_TO - 1, RAIL_HEIGHT + height, Math.max(a, b)],
      })
    }
    for (let x = GALLERY_FROM + 4; x < GALLERY_TO; x += 8) {
      const a = z + side * INNER_HALF
      const b = z + side * (INNER_HALF - 0.1)
      decor.push({
        kind: 'lamp',
        min: [x - 0.5, RAIL_HEIGHT + 2.8, Math.min(a, b)],
        max: [x + 0.5, RAIL_HEIGHT + 3, Math.max(a, b)],
      })
    }
  }
  return decor
}
