import { Collider } from '../collision/collider.ts'
import { GROUND_BASE, HALF_EXTENT } from './bounds.ts'
import { CELL_SIZE, GRID_SIZE, STEPS, cellCentre, cellKey } from './roads.ts'
import type { Decor, Point, Station } from './types.ts'

/*
 * One straight east-west line at a constant height, with a terminus station at
 * each end. A straight, level line keeps the train colliders axis-aligned.
 */

/** Height of the track bed. */
export const RAIL_HEIGHT = GROUND_BASE + 2
/** Height of a platform and of a car floor above the track bed. */
export const CAR_FLOOR = 1
/** Half width of a car; platforms start just beyond it. */
export const CAR_HALF_WIDTH = 1.5

/** Rows a seed may give the line: clear of the band of the main road. */
export const RAIL_ROWS: readonly number[] = [78, 80, 367, 369]
/** Columns where a road crosses the line: those of the district avenues. */
export const CROSSING_COLUMNS: readonly number[] = [64, 128, 192, 256, 320, 384]
/** First column of each three-cell station, west then east. */
export const STATION_COLUMNS: readonly number[] = [6, 439]

export const PLATFORM_LENGTH = 24
const PLATFORM_DEPTH = 3
const PLATFORM_GAP = 0.1
const STEP_COUNT = 4
const STEP_RUN = 0.6

/** Distance from the track centre to the station building centre. */
export const STATION_SETBACK = 11

/** `side` is the direction of the platform from the track: toward the centre. */
export const platformSide = (row: number): 1 | -1 =>
  row < GRID_SIZE / 2 ? 1 : -1

/** Cells a station occupies next to the line. */
export function stationCells(row: number): number[] {
  const side = platformSide(row)
  return STATION_COLUMNS.flatMap((column) =>
    [0, 1, 2].flatMap((offset) => [
      cellKey(column + offset, row + side),
      cellKey(column + offset, row + side * 2),
    ]),
  )
}

export const stations = (row: number): Station[] =>
  STATION_COLUMNS.map((column) => ({
    x: cellCentre(column + 1),
    z: cellCentre(row),
  }))

/** Platform slab and the stairs at its end nearest the map centre. */
export function platformColliders(station: Station, row: number): Collider[] {
  const side = platformSide(row)
  const inner = station.x < 0 ? 1 : -1
  const near = station.z + side * (CAR_HALF_WIDTH + PLATFORM_GAP)
  const far = near + side * PLATFORM_DEPTH
  const box = (x0: number, x1: number, height: number) =>
    new Collider({
      minx: Math.min(x0, x1),
      maxx: Math.max(x0, x1),
      miny: RAIL_HEIGHT,
      maxy: RAIL_HEIGHT + height,
      minz: Math.min(near, far),
      maxz: Math.max(near, far),
      kind: 'platform',
    })
  const end = station.x + (inner * PLATFORM_LENGTH) / 2
  const colliders = [
    box(station.x - PLATFORM_LENGTH / 2, station.x + PLATFORM_LENGTH / 2, 1),
  ]
  // Treads rise toward the platform in steps the player can walk up.
  for (let step = 1; step < STEP_COUNT; step++) {
    const from = end + inner * (STEP_COUNT - 1 - step) * STEP_RUN
    colliders.push(
      box(from, from + inner * STEP_RUN, (CAR_FLOOR * step) / STEP_COUNT),
    )
  }
  return colliders
}

/** Rails and sleepers, seen but never collided with. */
export function trackDecor(row: number, bed: (x: number) => number): Decor[] {
  const z = cellCentre(row)
  const decor: Decor[] = []
  for (let x = -HALF_EXTENT; x < HALF_EXTENT; x += 1.5) {
    const y = bed(x + 0.75)
    decor.push({
      kind: 'sleeper',
      min: [x + 0.6, y, z - 1.2],
      max: [x + 0.9, y + 0.06, z + 1.2],
    })
    for (const offset of [-0.75, 0.75]) {
      decor.push({
        kind: 'rail',
        min: [x, y + 0.06, z + offset - 0.05],
        max: [x + 1.5, y + 0.16, z + offset + 0.05],
      })
    }
  }
  return decor
}

/**
 * Shortest dirt path, cell by cell, from a station to a road, avoiding the
 * cells in `blocked`. Returns the cells walked, station end first.
 */
export function footpath(
  start: number,
  roads: ReadonlySet<number>,
  blocked: ReadonlySet<number>,
): number[] {
  const previous = new Map<number, number>([[start, -1]])
  const queue = [start]
  for (let head = 0; head < queue.length; head++) {
    const key = queue[head]
    if (roads.has(key)) {
      const path: number[] = []
      for (let at = key; at !== -1; at = previous.get(at)!) path.push(at)
      return path.reverse()
    }
    const i = key % GRID_SIZE
    const j = Math.floor(key / GRID_SIZE)
    for (const [di, dj] of Object.values(STEPS)) {
      const next = cellKey(i + di, j + dj)
      const inside =
        i + di >= 0 && i + di < GRID_SIZE && j + dj >= 0 && j + dj < GRID_SIZE
      if (!inside || previous.has(next) || blocked.has(next)) continue
      previous.set(next, key)
      queue.push(next)
    }
  }
  return []
}

export const cellPoint = (key: number): Point => ({
  x: -HALF_EXTENT + ((key % GRID_SIZE) + 0.5) * CELL_SIZE,
  z: -HALF_EXTENT + (Math.floor(key / GRID_SIZE) + 0.5) * CELL_SIZE,
})
