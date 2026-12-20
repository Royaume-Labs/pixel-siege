import { OPENING_SIDES, OPENING_TYPES } from './world-constants.js'

/**
 * Building modules: the openings rolled from a definition, the wall segments
 * cut around them and the colliders built from the segment layout.
 *
 * Everything mirrors the legacy `sideOpenings`, `buildWallSide` and
 * `build*` wall layout exactly, including the draw order and the tolerances,
 * so a seed generates the same walls, doors, windows and gaps as v5.
 */

const SIDES = OPENING_SIDES

/** Legacy `sideOpenings` defaults. */
const DEFAULT_DOOR_WIDTH = 2.2
const DEFAULT_DOOR_HEIGHT = 2.5
const DEFAULT_WINDOW_WIDTH = 1.7
const DEFAULT_SILL = 1.0
const DEFAULT_HEAD = 2.2

/** Legacy `buildWallSide` defaults and tolerances. */
const SEGMENT_TOLERANCE = 0.04
const MIN_SEGMENT_LENGTH = 0.06
const DOOR_HEAD_GAP = 0.05
const WINDOW_SILL_MIN = 0.06
const WINDOW_HEAD_GAP = 0.06

/** Legacy `sideOpenings`: a side needs at least this length for a window. */
const MIN_WINDOW_SIDE_LENGTH = 6

/** Door offsets stay this far from the wall ends (legacy `1.8`). */
const DOOR_MARGIN = 1.8
const DOOR_MIN_RANGE = 1.9
const WINDOW_MARGIN = 1.5
const WINDOW_DOOR_CLEARANCE = 0.6

const SIDE_LENGTHS = Object.freeze({
  N: 'width',
  S: 'width',
  E: 'depth',
  W: 'depth',
})

/** Draw an integer range; a fixed range consumes no random draw. */
function drawInt(rng, min, max) {
  return min === max ? min : rng.int(min, max)
}

/** Legacy `clamp`. */
function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value
}

/**
 * Roll the openings of one building from its definition spec, in the exact
 * legacy draw order: the window count first (`windows: rng.int(...)` is an
 * argument of the legacy call), then the door sides shuffle and door offsets,
 * then one `pick` and one `range` per window attempt.
 *
 * @param {object} spec Normalized opening spec of the definition.
 * @param {import('../core/rng.js').SeededRandom} rng
 * @param {{ width: number, depth: number }} body Body size in world units.
 * @returns {{ side: string, start: number, end: number, type: string, height: number|null, sill: number|null, head: number|null }[]}
 */
export function rollOpenings(spec, rng, body) {
  const openings = []

  if (spec.gaps !== null) {
    for (const side of SIDES) {
      const length = body[SIDE_LENGTHS[side]]
      for (const gap of rollGaps(spec.gaps, rng, length)) {
        openings.push({ side, ...gap })
      }
    }
    return openings
  }

  const windowCount =
    spec.windows === null ? 0 : drawInt(rng, spec.windows.min, spec.windows.max)

  const lengths = {
    N: body.width,
    S: body.width,
    E: body.depth,
    W: body.depth,
  }
  const doorWidth = spec.doorWidth ?? DEFAULT_DOOR_WIDTH
  const doorHeight = spec.doorHeight ?? DEFAULT_DOOR_HEIGHT
  const windowWidth = spec.windowWidth ?? DEFAULT_WINDOW_WIDTH
  const sill = spec.sill ?? DEFAULT_SILL
  const head = spec.head ?? DEFAULT_HEAD

  const doorCount = spec.doors ?? 0
  if (doorCount > 0) {
    const doorSides = rng.shuffle(SIDES).slice(0, doorCount)
    for (const side of doorSides) {
      const length = lengths[side]
      const start = rng.range(
        DOOR_MARGIN,
        Math.max(DOOR_MIN_RANGE, length - doorWidth - DOOR_MARGIN),
      )
      openings.push({
        side,
        start,
        end: start + doorWidth,
        type: OPENING_TYPES.DOOR,
        height: doorHeight,
        sill: null,
        head: null,
      })
    }
  }

  for (let index = 0; index < windowCount; index++) {
    const side = rng.pick(SIDES)
    const length = lengths[side]
    if (length < MIN_WINDOW_SIDE_LENGTH) continue
    const start = rng.range(WINDOW_MARGIN, length - windowWidth - WINDOW_MARGIN)
    const overlaps = openings.some(
      (opening) =>
        opening.side === side &&
        start < opening.end + WINDOW_DOOR_CLEARANCE &&
        start + windowWidth > opening.start - WINDOW_DOOR_CLEARANCE,
    )
    if (overlaps) continue
    openings.push({
      side,
      start,
      end: start + windowWidth,
      type: OPENING_TYPES.WINDOW,
      height: null,
      sill,
      head,
    })
  }

  return openings
}

/**
 * Legacy ruin `mkOps`: random wall breaches rolled along one side.
 *
 * @param {object} gaps Normalized gaps spec of the definition.
 * @param {import('../core/rng.js').SeededRandom} rng
 * @param {number} length Wall length in world units.
 */
function rollGaps(gaps, rng, length) {
  const openings = []
  let cursor = rng.range(gaps.start.min, gaps.start.max)
  while (cursor < length - gaps.stop) {
    const chunk = rng.range(gaps.length.min, gaps.length.max)
    if (rng.chance(gaps.chance)) {
      openings.push({
        start: cursor,
        end: Math.min(length - gaps.edge, cursor + chunk),
        type: OPENING_TYPES.GAP,
        height: null,
        sill: null,
        head: null,
      })
    }
    cursor += chunk + rng.range(gaps.spacing.min, gaps.spacing.max)
  }
  return openings
}

/**
 * Cut the wall segments of one building side around its openings, exactly
 * like the legacy `buildWallSide`: a door leaves the wall above the door
 * head, a window leaves a sill below and a lintel above, a gap leaves a full
 * breach.
 *
 * @param {object} wall `{ side, length, height }` of the wall.
 * @param {object[]} openings Openings of the whole building.
 * @returns {{ side: string, start: number, end: number, bottom: number, top: number }[]}
 */
export function segmentWall(wall, openings) {
  const { side, length, height } = wall
  const relevant = openings
    .filter(
      (opening) =>
        opening.side === side &&
        opening.end > 0.01 &&
        opening.start < length - 0.01,
    )
    .map((opening) => ({
      start: clamp(opening.start, 0, length),
      end: clamp(opening.end, 0, length),
      type: opening.type,
      height: opening.height,
      sill: opening.sill,
      head: opening.head,
    }))
    .sort((left, right) => left.start - right.start)

  const segments = []
  let cursor = 0
  for (const opening of relevant) {
    if (opening.start > cursor + SEGMENT_TOLERANCE) {
      segments.push({
        side,
        start: cursor,
        end: opening.start,
        bottom: 0,
        top: height,
      })
    }
    if (opening.type === OPENING_TYPES.DOOR) {
      const doorHeight = Math.min(height, opening.height ?? DEFAULT_DOOR_HEIGHT)
      if (height > doorHeight + DOOR_HEAD_GAP) {
        segments.push({
          side,
          start: opening.start,
          end: opening.end,
          bottom: doorHeight,
          top: height,
        })
      }
    } else if (opening.type === OPENING_TYPES.WINDOW) {
      const sill = opening.sill ?? DEFAULT_SILL
      const head = Math.min(height, opening.head ?? DEFAULT_HEAD)
      if (sill > WINDOW_SILL_MIN) {
        segments.push({
          side,
          start: opening.start,
          end: opening.end,
          bottom: 0,
          top: sill,
        })
      }
      if (height > head + WINDOW_HEAD_GAP) {
        segments.push({
          side,
          start: opening.start,
          end: opening.end,
          bottom: head,
          top: height,
        })
      }
    }
    cursor = Math.max(cursor, opening.end)
  }
  if (cursor < length - SEGMENT_TOLERANCE) {
    segments.push({ side, start: cursor, end: length, bottom: 0, top: height })
  }

  return segments.filter(
    (segment) => segment.end - segment.start > MIN_SEGMENT_LENGTH,
  )
}

/**
 * Build the wall colliders of one building: every side is cut around the
 * rolled openings, then each remaining segment becomes a solid `wall` slab
 * centred on the body edge (legacy `buildWallSide` layout).
 *
 * @param {object} definition Frozen building definition.
 * @param {{ x: number, z: number, width: number, depth: number, height: number, id: string }} bounds
 * @param {object[]} openings Openings rolled for the instance.
 * @returns {object[]} Wall collider descriptors.
 */
export function createWallColliders(definition, bounds, openings) {
  const { id, x, z, width, height, depth } = bounds
  const halfWidth = width / 2
  const halfDepth = depth / 2
  const thickness = definition.wallThickness
  const colliders = []

  const walls = [
    { side: 'N', length: width, originX: x - halfWidth, fixed: z - halfDepth },
    { side: 'S', length: width, originX: x - halfWidth, fixed: z + halfDepth },
    { side: 'W', length: depth, originX: z - halfDepth, fixed: x - halfWidth },
    { side: 'E', length: depth, originX: z - halfDepth, fixed: x + halfWidth },
  ]

  for (const wall of walls) {
    const segments = segmentWall(
      { side: wall.side, length: wall.length, height },
      openings,
    )
    for (const segment of segments) {
      const length = segment.end - segment.start
      const middle = wall.originX + (segment.start + segment.end) / 2
      const alongX = wall.side === 'N' || wall.side === 'S'
      colliders.push({
        kind: 'wall',
        map: true,
        structureId: id,
        minx: alongX ? middle - length / 2 : wall.fixed - thickness / 2,
        maxx: alongX ? middle + length / 2 : wall.fixed + thickness / 2,
        miny: segment.bottom,
        maxy: segment.top,
        minz: alongX ? wall.fixed - thickness / 2 : middle - length / 2,
        maxz: alongX ? wall.fixed + thickness / 2 : middle + length / 2,
        alive: true,
        solid: true,
        destructible: false,
        explosive: false,
        hp: 0,
        maxhp: 0,
        score: 0,
      })
    }
  }
  return colliders
}

/**
 * Read-only module descriptors of a generated building: the wall segments cut
 * around the openings (`kind: 'wall'`) and the roof when the definition has
 * one (`kind: 'roof'`).
 *
 * @param {object} definition Frozen building definition.
 * @param {{ x: number, z: number, width: number, depth: number, height: number }} bounds
 * @param {object[]} openings Openings rolled for the instance.
 * @param {object|null} roof Normalized roof spec, or null.
 * @returns {object[]} Module descriptors.
 */
export function createBuildingModules(definition, bounds, openings, roof) {
  const { width, height, depth, x, z } = bounds
  const modules = []
  const walls = [
    { side: 'N', length: width, originX: x - width / 2, fixed: z - depth / 2 },
    { side: 'S', length: width, originX: x - width / 2, fixed: z + depth / 2 },
    { side: 'W', length: depth, originX: z - depth / 2, fixed: x - width / 2 },
    { side: 'E', length: depth, originX: z - depth / 2, fixed: x + width / 2 },
  ]
  for (const wall of walls) {
    for (const segment of segmentWall(
      { side: wall.side, length: wall.length, height },
      openings,
    )) {
      modules.push({
        kind: 'wall',
        side: wall.side,
        axis: wall.side === 'N' || wall.side === 'S' ? 'x' : 'z',
        start: segment.start,
        end: segment.end,
        bottom: segment.bottom,
        top: segment.top,
        fixed: wall.fixed,
        thickness: definition.wallThickness,
      })
    }
  }
  if (roof !== null) {
    modules.push({
      kind: 'roof',
      bottom: height,
      top: height + roof.thickness,
      expand: { ...roof.expand },
    })
  }
  return modules
}
