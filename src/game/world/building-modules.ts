import {
  DEFAULT_DOOR_HEIGHT,
  DEFAULT_DOOR_WIDTH,
  DEFAULT_HEAD,
  DEFAULT_SILL,
  DEFAULT_WINDOW_WIDTH,
  type GapsSpec,
  type OpeningSpec,
} from './opening-spec.ts'
import { Collider, type ColliderData } from './collision/collider.ts'
import {
  OPENING_SIDES,
  OPENING_TYPES,
  type OpeningSide,
} from './world-constants.ts'
import type {
  BuildingModule,
  Opening,
  OpeningInput,
} from './structures/building.ts'
import type { StructureDefinition } from './structures/structure-definition.ts'
import type { SeededRandom } from '../core/rng.ts'

/**
 * Building modules: the openings rolled from a definition, the wall segments
 * cut around them and the colliders built from the segment layout.
 *
 * Everything mirrors the legacy `sideOpenings`, `buildWallSide` and
 * `build*` wall layout exactly, including the draw order and the tolerances,
 * so a seed generates the same walls, doors, windows and gaps as v5.
 */

// `shuffle` and `pick` only read the list they are given.
const SIDES = OPENING_SIDES as readonly OpeningSide[] as OpeningSide[]

/**
 * Side order of the legacy ruin gap rolls: `buildRuin` calls `mkOps` for the
 * north wall, the south wall, then the west and the east walls (legacy order
 * `N`, `S`, `W`, `E`), while `sideOpenings` shuffles and picks door and
 * window sides in `N`, `S`, `E`, `W` order. The draw order is part of the
 * contract, so gaps use their own order.
 */
const GAP_SIDES = Object.freeze(['N', 'S', 'W', 'E'] as const)

/** Roof shapes a building definition can declare. */
export const ROOF_KINDS = Object.freeze({ SLAB: 'slab', BANDS: 'bands' })

/** Draws used by world generation, so tests can script them. */
export type GenerationRng = Pick<
  SeededRandom,
  'next' | 'int' | 'range' | 'chance' | 'pick' | 'shuffle'
>

export type Roof = Readonly<
  {
    expand: Readonly<{ width: number; depth: number }>
    thickness: number
    beforeDecor: boolean
  } & (
    | { kind: typeof ROOF_KINDS.SLAB }
    | ({ kind: typeof ROOF_KINDS.BANDS } & RoofBandSizes)
  )
>

export interface RoofBandSizes {
  strip: number
  middle: number
  overhang: number
}

/** Body of a building instance. */
export interface BuildingBounds {
  id: string
  x: number
  z: number
  width: number
  depth: number
  height: number
}

export interface WallSegment {
  side: string
  start: number
  end: number
  bottom: number
  top: number
}

/** Prop a building module asks the placer to create later. */
export interface PendingProp {
  source: string
  definitionId: string
  x: number
  z: number
  size?: number
}

export interface BuildingDecor {
  colliders: ColliderData[]
  modules: BuildingModule[]
  pendingProps: PendingProp[]
}

/** Definition fields read by the functions below. */
type WallDefinition = Pick<StructureDefinition, 'wallThickness'>
type DecorDefinition = Pick<
  StructureDefinition,
  'id' | 'modules' | 'wallThickness'
>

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
} as const)

/** Draw an integer range; a fixed range consumes no random draw. */
function drawInt(rng: GenerationRng, min: number, max: number) {
  return min === max ? min : rng.int(min, max)
}

/** Legacy `clamp`. */
function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value
}

/**
 * Roll the openings of one building from its definition spec, in the exact
 * legacy draw order: the window count first (`windows: rng.int(...)` is an
 * argument of the legacy call), then the door sides shuffle and door offsets,
 * then one `pick` and one `range` per window attempt.
 *
 * @param spec Normalized opening spec of the definition.
 * @param body Body size in world units.
 */
export function rollOpenings(
  spec: Readonly<OpeningSpec>,
  rng: GenerationRng,
  body: { width: number; depth: number },
): Opening[] {
  const openings: Opening[] = []

  if (spec.gaps !== null) {
    for (const side of GAP_SIDES) {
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
 * @param gaps Normalized gaps spec of the definition.
 * @param length Wall length in world units.
 */
function rollGaps(
  gaps: Readonly<GapsSpec>,
  rng: GenerationRng,
  length: number,
): Omit<Opening, 'side'>[] {
  const openings: Omit<Opening, 'side'>[] = []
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
 * @param wall `{ side, length, height }` of the wall.
 * @param openings Openings of the whole building.
 */
export function segmentWall(
  wall: { side: string; length: number; height: number },
  openings: readonly OpeningInput[],
): WallSegment[] {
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

  const segments: WallSegment[] = []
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
 * @param definition Frozen building definition.
 * @param openings Openings rolled for the instance.
 * @returns Wall collider descriptors.
 */
export function createWallColliders(
  definition: WallDefinition,
  bounds: BuildingBounds,
  openings: readonly OpeningInput[],
): Collider[] {
  const { id, x, z, width, height, depth } = bounds
  const halfWidth = width / 2
  const halfDepth = depth / 2
  // Set on every building definition.
  const thickness = definition.wallThickness!
  const colliders: Collider[] = []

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
      colliders.push(
        new Collider({
          kind: 'wall',
          map: true,
          structureId: id,
          minx: alongX ? middle - length / 2 : wall.fixed - thickness / 2,
          maxx: alongX ? middle + length / 2 : wall.fixed + thickness / 2,
          miny: segment.bottom,
          maxy: segment.top,
          minz: alongX ? wall.fixed - thickness / 2 : middle - length / 2,
          maxz: alongX ? wall.fixed + thickness / 2 : middle + length / 2,
        }),
      )
    }
  }
  return colliders
}

/**
 * Roof slab positions of a banded roof (legacy `buildWarehouse` skylight
 * strips): two full-depth strips along the body edges and a narrower one
 * offset by `strip / 2` from the centre, transcribed from the legacy formula
 * `[cz - d/2 - overhang + strip/2, cz + strip/2, cz + d/2 + overhang - strip/2]`.
 *
 * @param roof Banded roof spec.
 * @param bounds Building bounds.
 * @returns Bands in build order.
 */
export function roofBands(
  roof: RoofBandSizes,
  bounds: { z: number; depth: number },
): { z: number; depth: number }[] {
  const outer = bounds.depth / 2 + roof.overhang - roof.strip / 2
  return [
    { z: bounds.z - outer, depth: roof.strip },
    { z: bounds.z + roof.strip / 2, depth: roof.middle },
    { z: bounds.z + outer, depth: roof.strip },
  ]
}

/**
 * Read-only module descriptors of a generated building: the wall segments cut
 * around the openings (`kind: 'wall'`) and the roof when the definition has
 * one (`kind: 'roof'`).
 *
 * @param definition Frozen building definition.
 * @param openings Openings rolled for the instance.
 * @param roof Normalized roof spec, or null.
 * @returns Module descriptors.
 */
export function createBuildingModules(
  definition: WallDefinition,
  bounds: Omit<BuildingBounds, 'id'>,
  openings: readonly OpeningInput[],
  roof: Roof | null,
): BuildingModule[] {
  const { width, height, depth, x, z } = bounds
  const modules: BuildingModule[] = []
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
    if (roof.kind === ROOF_KINDS.BANDS) {
      modules.push({
        kind: 'roof-bands',
        bottom: height,
        top: height + roof.thickness,
        expand: { ...roof.expand },
        bands: roofBands(roof, bounds).map((band) => ({
          z: band.z,
          depth: band.depth,
        })),
      })
    } else {
      modules.push({
        kind: 'roof',
        bottom: height,
        top: height + roof.thickness,
        expand: { ...roof.expand },
      })
    }
  }
  return modules
}

/** Box collider shared by every solid module (legacy `worldBox`). */
function boxCollider(
  kind: string,
  map: boolean,
  structureId: string,
  box: {
    bottom: number
    height: number
    x: number
    z: number
    width: number
    depth: number
  },
) {
  return Collider.fromBox({
    kind,
    map,
    structureId,
    x: box.x,
    y: box.bottom,
    z: box.z,
    width: box.width,
    height: box.height,
    depth: box.depth,
  })
}

function readDecorNumber<T extends object>(
  module: T,
  key: keyof T & string,
  label: string,
) {
  const value: unknown = module[key]
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${label} ${key} must be a finite number`)
  }
  return value
}

/**
 * Roll the decorative and interior modules declared by a definition and turn
 * them into colliders and module descriptors, in the exact legacy draw order.
 *
 * Supported module kinds, transcribed from the legacy builders:
 * - `parapet`: four solid roof boxes standing on the roof edge (house);
 * - `chimney`: one roof box at a random spot inside `spread` of the centre;
 * - `pillar`: four interior wall pillars (warehouse);
 * - `partition`: an interior wall along X with a door opening (lab);
 * - `cross-partition`: the second lab partition, rolled only when the body is
 *   deeper than `minDepth`, standing along Z from the north wall to the
 *   central partition with a fixed door opening;
 * - `roof-plot`: four solid boxes on the roof corners (bunker, tower);
 * - `rubble`: destructible-looking rubble boxes on the floor (ruin);
 * - `column`: one remaining wall column (ruin);
 * - `prop-stash`: decorative props stashed along the building sides
 *   (warehouse crates, legacy `WORLD.pendingCrates`). The module produces no
 *   collider of its own: it emits `pendingProps` descriptors that the
 *   generator turns into real `Prop` instances later in the legacy accessory
 *   order.
 *
 * The boxes standing on the roof (parapets, chimney, roof plots) sit on top of
 * the roof slab, at `height + roof.thickness` like their legacy builders.
 *
 * @param definition Frozen building definition.
 * @param roof Normalized roof spec, or null.
 */
export function createBuildingDecor(
  definition: DecorDefinition,
  rng: GenerationRng,
  bounds: BuildingBounds,
  roof: { thickness: number } | null = null,
): BuildingDecor {
  const { id, x, z, width, height, depth } = bounds
  const roofTop = height + (roof === null ? 0 : roof.thickness)
  const colliders: ColliderData[] = []
  const modules: BuildingModule[] = []
  const pendingProps: PendingProp[] = []
  if (!Array.isArray(definition.modules)) {
    return { colliders, modules, pendingProps }
  }

  for (const module of definition.modules) {
    const label = `Definition "${definition.id}" module "${module.kind}"`
    switch (module.kind) {
      case 'parapet': {
        const parapetHeight = readDecorNumber(module, 'height', label)
        const thickness = readDecorNumber(module, 'thickness', label)
        const offset = readDecorNumber(module, 'offset', label)
        const boxes = [
          {
            x,
            z: z - depth / 2 - offset,
            width: width + 2 * thickness,
            depth: thickness,
          },
          {
            x,
            z: z + depth / 2 + offset,
            width: width + 2 * thickness,
            depth: thickness,
          },
          {
            x: x - width / 2 - offset,
            z,
            width: thickness,
            depth: depth + 2 * thickness,
          },
          {
            x: x + width / 2 + offset,
            z,
            width: thickness,
            depth: depth + 2 * thickness,
          },
        ]
        for (const box of boxes) {
          colliders.push(
            boxCollider('roof', false, id, {
              ...box,
              bottom: roofTop,
              height: parapetHeight,
            }),
          )
        }
        modules.push({
          kind: 'roof-parapet',
          height: parapetHeight,
          thickness,
          offset,
        })
        break
      }
      case 'chimney': {
        const chance = readDecorNumber(module, 'chance', label)
        if (!rng.chance(chance)) break
        const spread = readDecorNumber(module, 'spread', label)
        const chimneyWidth = readDecorNumber(module, 'width', label)
        const chimneyDepth = readDecorNumber(module, 'depth', label)
        const chimneyHeight = readDecorNumber(module, 'height', label)
        const cx = x + rng.range(-width * spread, width * spread)
        const cz = z + rng.range(-depth * spread, depth * spread)
        colliders.push(
          boxCollider('roof', false, id, {
            x: cx,
            z: cz,
            width: chimneyWidth,
            depth: chimneyDepth,
            bottom: roofTop,
            height: chimneyHeight,
          }),
        )
        modules.push({
          kind: 'roof-chimney',
          x: cx,
          z: cz,
          width: chimneyWidth,
          height: chimneyHeight,
        })
        break
      }
      case 'pillar': {
        const size = readDecorNumber(module, 'size', label)
        const offset = readDecorNumber(module, 'offset', label)
        for (const ix of [-1, 1]) {
          for (const iz of [-1, 1]) {
            const px = x + ix * width * offset
            const pz = z + iz * depth * offset
            colliders.push(
              boxCollider('wall', true, id, {
                x: px,
                z: pz,
                width: size,
                depth: size,
                bottom: 0,
                height,
              }),
            )
            modules.push({ kind: 'pillar', x: px, z: pz, size })
          }
        }
        break
      }
      case 'partition': {
        const thickness = readDecorNumber(module, 'thickness', label)
        const doorWidth = readDecorNumber(module, 'doorWidth', label)
        const doorHeight = readDecorNumber(module, 'doorHeight', label)
        const door = module.door === undefined ? null : module.door
        // Legacy `buildLab`: the partition runs from the inner face of the
        // outer walls (`th / 2`, the building wall thickness) even though the
        // partition itself is thinner (`th * 0.7`).
        const startX = x - width / 2 + definition.wallThickness! / 2
        const endX = x + width / 2 - definition.wallThickness! / 2
        const length = endX - startX
        const openings: OpeningInput[] = []
        if (door !== null) {
          const doorStart = rng.range(
            readDecorNumber(door, 'min', label),
            length - readDecorNumber(door, 'margin', label) - doorWidth,
          )
          openings.push({
            side: 'N',
            start: doorStart,
            end: doorStart + doorWidth,
            type: OPENING_TYPES.DOOR,
            height: doorHeight,
            sill: null,
            head: null,
          })
        }
        const segments = segmentWall({ side: 'N', length, height }, openings)
        for (const segment of segments) {
          const segmentLength = segment.end - segment.start
          const middle = startX + (segment.start + segment.end) / 2
          colliders.push({
            kind: 'wall',
            map: true,
            structureId: id,
            minx: middle - segmentLength / 2,
            maxx: middle + segmentLength / 2,
            miny: segment.bottom,
            maxy: segment.top,
            minz: z - thickness / 2,
            maxz: z + thickness / 2,
            alive: true,
            solid: true,
            destructible: false,
            explosive: false,
            hp: 0,
            maxhp: 0,
            score: 0,
          })
          modules.push({
            kind: 'partition',
            start: segment.start,
            end: segment.end,
            bottom: segment.bottom,
            top: segment.top,
          })
        }
        break
      }
      case 'cross-partition': {
        const minDepth = readDecorNumber(module, 'minDepth', label)
        if (depth <= minDepth) break
        const chance = readDecorNumber(module, 'chance', label)
        const offset = readDecorNumber(module, 'offset', label)
        const ratio = readDecorNumber(module, 'thicknessRatio', label)
        const shrink = readDecorNumber(module, 'shrink', label)
        const door = module.door === undefined ? null : module.door
        const fixedX = x + (rng.chance(chance) ? -1 : 1) * width * offset
        const startZ = z - depth / 2 + definition.wallThickness! / 2
        const length = depth / 2 - definition.wallThickness! / 2 - shrink
        const thickness = definition.wallThickness! * ratio
        const openings: OpeningInput[] = []
        if (door !== null) {
          openings.push({
            side: 'N',
            start: readDecorNumber(door, 'start', label),
            end: readDecorNumber(door, 'end', label),
            type: OPENING_TYPES.DOOR,
            height: readDecorNumber(door, 'height', label),
            sill: null,
            head: null,
          })
        }
        for (const segment of segmentWall(
          { side: 'N', length, height },
          openings,
        )) {
          const start = startZ + segment.start
          const end = startZ + segment.end
          colliders.push({
            kind: 'wall',
            map: true,
            structureId: id,
            minx: fixedX - thickness / 2,
            maxx: fixedX + thickness / 2,
            miny: segment.bottom,
            maxy: segment.top,
            minz: start,
            maxz: end,
            alive: true,
            solid: true,
            destructible: false,
            explosive: false,
            hp: 0,
            maxhp: 0,
            score: 0,
          })
          modules.push({
            kind: 'cross-partition',
            x: fixedX,
            start,
            end,
            bottom: segment.bottom,
            top: segment.top,
          })
        }
        break
      }
      case 'roof-plot': {
        // `inset` is subtracted from the body half extents; a negative inset
        // pushes the plots past the body edge (legacy tower: `w / 2 + 0.25`).
        const size = readDecorNumber(module, 'size', label)
        const plotHeight = readDecorNumber(module, 'height', label)
        const inset = readDecorNumber(module, 'inset', label)
        for (const ix of [-1, 1]) {
          for (const iz of [-1, 1]) {
            const px = x + ix * (width / 2 - inset)
            const pz = z + iz * (depth / 2 - inset)
            colliders.push(
              boxCollider('roof', false, id, {
                x: px,
                z: pz,
                width: size,
                depth: size,
                bottom: roofTop,
                height: plotHeight,
              }),
            )
            modules.push({ kind: 'roof-plot', x: px, z: pz, size })
          }
        }
        break
      }
      case 'rubble': {
        // A range for rubble, checked by its definition.
        const count = module.count as { min: number; max: number }
        const lengthMin = readDecorNumber(module, 'lengthMin', label)
        const lengthMax = readDecorNumber(module, 'lengthMax', label)
        const heightMin = readDecorNumber(module, 'heightMin', label)
        const heightMax = readDecorNumber(module, 'heightMax', label)
        const depthMin = readDecorNumber(module, 'depthMin', label)
        const depthMax = readDecorNumber(module, 'depthMax', label)
        const inset = readDecorNumber(module, 'inset', label)
        // Legacy `for (let i = 0; i < rng.int(3, 5); i++)`: the loop condition
        // re-rolls the rubble count on every iteration, so the roll happens
        // before each box and stops as soon as the rolled count is not greater
        // than the number of boxes already placed. Preserved as-is (§8).
        for (
          let index = 0;
          index < drawInt(rng, count.min, count.max);
          index++
        ) {
          const sx = rng.range(lengthMin, lengthMax)
          const sy = rng.range(heightMin, heightMax)
          const sz = rng.range(depthMin, depthMax)
          const px = x + rng.range(-width / 2 + inset, width / 2 - inset)
          const pz = z + rng.range(-depth / 2 + inset, depth / 2 - inset)
          colliders.push(
            boxCollider('prop', true, id, {
              x: px,
              z: pz,
              width: sx,
              depth: sz,
              bottom: 0,
              height: sy,
            }),
          )
          modules.push({
            kind: 'rubble',
            x: px,
            z: pz,
            width: sx,
            height: sy,
            depth: sz,
          })
        }
        break
      }
      case 'column': {
        const chance = readDecorNumber(module, 'chance', label)
        if (!rng.chance(chance)) break
        const spread = readDecorNumber(module, 'spread', label)
        const size = readDecorNumber(module, 'size', label)
        const extraHeight = readDecorNumber(module, 'extraHeight', label)
        const px = x + rng.range(-width * spread, width * spread)
        const pz = z + rng.range(-depth * spread, depth * spread)
        colliders.push(
          boxCollider('wall', true, id, {
            x: px,
            z: pz,
            width: size,
            depth: size,
            bottom: 0,
            height: height + extraHeight,
          }),
        )
        modules.push({ kind: 'column', x: px, z: pz, size })
        break
      }
      case 'prop-stash': {
        const prop = module.prop
        if (typeof prop !== 'string' || prop.length === 0) {
          throw new TypeError(`${label} prop must be a non-empty string`)
        }
        const count = readDecorNumber(module, 'count', label)
        const inset = readDecorNumber(module, 'inset', label)
        const edgeInset = readDecorNumber(module, 'edgeInset', label)
        const sideChance = readDecorNumber(module, 'sideChance', label)
        const size = readDecorNumber(module, 'size', label)
        for (let index = 0; index < count; index++) {
          const px = x + rng.range(-width / 2 + inset, width / 2 - inset)
          const pz =
            z + (rng.chance(sideChance) ? 1 : -1) * (depth / 2 - edgeInset)
          pendingProps.push({
            source: 'prop-stash',
            definitionId: prop,
            x: px,
            z: pz,
            size,
          })
        }
        break
      }
      default:
        throw new TypeError(`${label} is unknown`)
    }
  }
  return { colliders, modules, pendingProps }
}
