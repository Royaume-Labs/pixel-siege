import {
  MAP_SIZE,
  OCCUPANCY,
  TILE_SIZE,
  WORLD_HALF_EXTENT,
} from './world-constants.ts'
import {
  assertKnownFields,
  assertNonEmptyString,
  assertPlainObject,
  readBoundedNumber,
} from './structures/structure-config.ts'
import type { Prop } from './structures/prop.ts'
import type { ColliderData } from './collision/collider.ts'
import type { GenerationRng, PendingProp } from './building-modules.ts'
import type {
  GenerationInput,
  Range,
  StructureDefinition,
} from './structures/structure-definition.ts'
import type {
  StructureOverrides,
  StructureRegistry,
} from './structures/structure-registry.ts'
import type { Dimensions } from './structures/structure-config.ts'

/**
 * Validation and deterministic placement of the legacy prop definitions
 * (`structures/legacy-props.ts`) on the free tiles of the occupancy grid.
 *
 * A prop definition describes where its instances come from through
 * `generation.placement.steps`: a list of placement blocks, each with a
 * legacy `order` and a `pattern`. The generator collects every step of every
 * prop definition of the pool, sorts them by `order` (stable) and runs the
 * matching pattern, so the legacy `genWorld` draw sequence (L935-977) is
 * reproduced exactly. Unknown fields throw so a typo in a definition fails
 * loudly instead of being silently dropped.
 *
 * Draw order contract: the free-tile list is shuffled once (`rng.shuffle`),
 * then each step draws in `order`. A `free-spot` step draws its count once
 * (`drawInt`) unless `rerollCount` is set: then it replays the legacy
 * `for (i = 0; i < rng.int(min, max); i++)` and re-draws the count on every
 * loop test (one draw per iteration plus one failing test). Per spot it draws
 * `alongX` (`rng.chance`), `variant` (`rng.pick`), `scale`, `size`, then the
 * companion (`chance`, `offsetX`, `offsetZ`, and `size` only when the offset
 * stays inside `WORLD_HALF_EXTENT - margin`). A `rows` step draws `alongX`
 * then the count per row.
 */

/** Raw step of `generation.placement.steps`. */
export interface PropStepInput {
  order: number
  pattern: string
  minRadius?: number
  count?: number | Range
  alongXChance?: number
  variant?: number
  scale?: Range
  size?: Range
  companion?: Companion
  rerollCount?: boolean
  rows?: number
  spacing?: number
  margin?: number
  line?: Line
  placements?: readonly {
    x: number | { road: number }
    z: number | { road: number }
  }[]
  radius?: number
  startAngle?: number
  angleStep?: number
  source?: string
}

export type Companion = Readonly<{
  chance: number
  offsetX: Range
  offsetZ: Range
  size: Range
  margin: number
}>

type Line = Readonly<{ from: number; to: number; step: number }>

type Coordinate = Readonly<
  { kind: 'fixed'; value: number } | { kind: 'road'; offset: number }
>

interface FreeSpotStep {
  order: number
  pattern: 'free-spot'
  minRadius: number
  count: Range
  alongXChance: number | undefined
  variant: number | undefined
  scale: Range | undefined
  size: Range | undefined
  companion: Companion | undefined
  rerollCount: boolean
}

interface RowsStep {
  order: number
  pattern: 'rows'
  minRadius: number
  rows: number
  alongXChance: number
  count: Range
  spacing: number
  margin: number
}

interface RoadLineStep {
  order: number
  pattern: 'road-line'
  line: Line
  placements: readonly Readonly<{ x: Coordinate; z: Coordinate }>[]
}

interface RingStep {
  order: number
  pattern: 'ring'
  count: number
  radius: number
  startAngle: number
  angleStep: number
}

interface AttachedStep {
  order: number
  pattern: 'attached'
  source: string
}

/** Validated placement step. */
export type PropStep = Readonly<
  FreeSpotStep | RowsStep | RoadLineStep | RingStep | AttachedStep
>

/** Definition fields read by the placer. */
export type PlaceableDefinition = Pick<
  StructureDefinition,
  | 'id'
  | 'dimensions'
  | 'metadata'
  | 'collision'
  | 'destructibility'
  | 'explosive'
>

export interface Spot {
  x: number
  z: number
  i: number
  j: number
}

const PLACEMENT_FIELDS = Object.freeze(['steps'])
const STEP_FIELDS = Object.freeze(['order', 'pattern'])
const RANGE_FIELDS = Object.freeze(['min', 'max'])
const LINE_FIELDS = Object.freeze(['from', 'to', 'step'])
const PLACEMENT_POINT_FIELDS = Object.freeze(['x', 'z'])
const ROAD_OFFSET_FIELDS = Object.freeze(['road'])

const FREE_SPOT_FIELDS = Object.freeze([
  ...STEP_FIELDS,
  'minRadius',
  'count',
  'alongXChance',
  'variant',
  'scale',
  'size',
  'companion',
  'rerollCount',
])
const COMPANION_FIELDS = Object.freeze([
  'chance',
  'offsetX',
  'offsetZ',
  'size',
  'margin',
])
const ROWS_FIELDS = Object.freeze([
  ...STEP_FIELDS,
  'minRadius',
  'rows',
  'alongXChance',
  'count',
  'spacing',
  'margin',
])
const ROAD_LINE_FIELDS = Object.freeze([...STEP_FIELDS, 'line', 'placements'])
const RING_FIELDS = Object.freeze([
  ...STEP_FIELDS,
  'count',
  'radius',
  'startAngle',
  'angleStep',
])
const ATTACHED_FIELDS = Object.freeze([...STEP_FIELDS, 'source'])

function readRange(value: Range, label: string, options = {}): Range {
  assertPlainObject(value, label)
  assertKnownFields(value, RANGE_FIELDS, label)
  const min = readBoundedNumber(value.min, `${label} min`, options)
  const max = readBoundedNumber(value.max, `${label} max`, options)
  if (max < min) {
    throw new RangeError(`${label} max must be greater than or equal to min`)
  }
  return Object.freeze({ min, max })
}

function readCount(value: number | Range, label: string): Range {
  if (typeof value === 'number') {
    const count = readBoundedNumber(value, label, {
      integer: true,
      minimum: 0,
    })
    return Object.freeze({ min: count, max: count })
  }
  return readRange(value, label, { integer: true, minimum: 0 })
}

function readProbability(value: unknown, label: string) {
  const probability = readBoundedNumber(value, label, { minimum: 0 })
  if (probability > 1) {
    throw new RangeError(`${label} must be between 0 and 1`)
  }
  return probability
}

function readRerollCount(value: unknown, label: string) {
  if (value === undefined) return false
  if (typeof value !== 'boolean') {
    throw new TypeError(`${label} must be a boolean`)
  }
  return value
}

function readCompanion(raw: Companion, label: string): Companion {
  assertPlainObject(raw, label)
  assertKnownFields(raw, COMPANION_FIELDS, label)
  return Object.freeze({
    chance: readProbability(raw.chance, `${label} chance`),
    offsetX: readRange(raw.offsetX, `${label} offsetX`, { minimum: -Infinity }),
    offsetZ: readRange(raw.offsetZ, `${label} offsetZ`, { minimum: -Infinity }),
    size: readRange(raw.size, `${label} size`, {
      minimum: 0,
      exclusiveMinimum: true,
    }),
    margin: readBoundedNumber(raw.margin, `${label} margin`, { minimum: 0 }),
  })
}

function readCoordinate(
  raw: number | { road: number },
  label: string,
): Coordinate {
  if (typeof raw === 'number') {
    return Object.freeze({
      kind: 'fixed' as const,
      value: readBoundedNumber(raw, label, { minimum: -Infinity }),
    })
  }
  assertPlainObject(raw, label)
  assertKnownFields(raw, ROAD_OFFSET_FIELDS, label)
  return Object.freeze({
    kind: 'road' as const,
    offset: readBoundedNumber(raw.road, `${label} road`, {
      minimum: -Infinity,
    }),
  })
}

// The readers reject a missing field at run time, hence the `!` below.
function readStep(raw: PropStepInput, index: number, label: string): PropStep {
  assertPlainObject(raw, `${label} step ${index}`)
  const stepLabel = `${label} step ${index}`
  const pattern = assertNonEmptyString(raw.pattern, `${stepLabel} pattern`)
  const base = {
    order: readBoundedNumber(raw.order, `${stepLabel} order`, {
      minimum: -Infinity,
    }),
    pattern,
  }

  switch (pattern) {
    case 'free-spot': {
      assertKnownFields(raw, FREE_SPOT_FIELDS, stepLabel)
      return Object.freeze({
        ...base,
        pattern,
        minRadius: readBoundedNumber(raw.minRadius, `${stepLabel} minRadius`, {
          minimum: 0,
        }),
        count: readCount(raw.count!, `${stepLabel} count`),
        alongXChance:
          raw.alongXChance === undefined
            ? undefined
            : readProbability(raw.alongXChance, `${stepLabel} alongXChance`),
        variant:
          raw.variant === undefined
            ? undefined
            : readBoundedNumber(raw.variant, `${stepLabel} variant`, {
                integer: true,
                minimum: 1,
              }),
        scale:
          raw.scale === undefined
            ? undefined
            : readRange(raw.scale, `${stepLabel} scale`, {
                minimum: 0,
                exclusiveMinimum: true,
              }),
        size:
          raw.size === undefined
            ? undefined
            : readRange(raw.size, `${stepLabel} size`, {
                minimum: 0,
                exclusiveMinimum: true,
              }),
        companion:
          raw.companion === undefined
            ? undefined
            : readCompanion(raw.companion, `${stepLabel} companion`),
        rerollCount: readRerollCount(
          raw.rerollCount,
          `${stepLabel} rerollCount`,
        ),
      })
    }
    case 'rows': {
      assertKnownFields(raw, ROWS_FIELDS, stepLabel)
      return Object.freeze({
        ...base,
        pattern,
        minRadius: readBoundedNumber(raw.minRadius, `${stepLabel} minRadius`, {
          minimum: 0,
        }),
        rows: readBoundedNumber(raw.rows, `${stepLabel} rows`, {
          integer: true,
          minimum: 0,
        }),
        alongXChance: readProbability(
          raw.alongXChance,
          `${stepLabel} alongXChance`,
        ),
        count: readCount(raw.count!, `${stepLabel} count`),
        spacing: readBoundedNumber(raw.spacing, `${stepLabel} spacing`, {
          minimum: 0,
          exclusiveMinimum: true,
        }),
        margin: readBoundedNumber(raw.margin, `${stepLabel} margin`, {
          minimum: 0,
        }),
      })
    }
    case 'road-line': {
      assertKnownFields(raw, ROAD_LINE_FIELDS, stepLabel)
      assertPlainObject(raw.line, `${stepLabel} line`)
      assertKnownFields(raw.line!, LINE_FIELDS, `${stepLabel} line`)
      const line = Object.freeze({
        from: readBoundedNumber(raw.line!.from, `${stepLabel} line from`, {
          integer: true,
          minimum: -Infinity,
        }),
        to: readBoundedNumber(raw.line!.to, `${stepLabel} line to`, {
          integer: true,
          minimum: -Infinity,
        }),
        step: readBoundedNumber(raw.line!.step, `${stepLabel} line step`, {
          integer: true,
          minimum: 1,
        }),
      })
      if (line.to < line.from) {
        throw new RangeError(`${stepLabel} line to must be >= from`)
      }
      if (!Array.isArray(raw.placements) || raw.placements.length === 0) {
        throw new TypeError(`${stepLabel} placements must be a non-empty array`)
      }
      const placements = raw.placements.map((point, pointIndex) => {
        const pointLabel = `${stepLabel} placements[${pointIndex}]`
        assertPlainObject(point, pointLabel)
        assertKnownFields(point, PLACEMENT_POINT_FIELDS, pointLabel)
        return Object.freeze({
          x: readCoordinate(point.x, `${pointLabel} x`),
          z: readCoordinate(point.z, `${pointLabel} z`),
        })
      })
      return Object.freeze({
        ...base,
        pattern,
        line,
        placements: Object.freeze(placements),
      })
    }
    case 'ring': {
      assertKnownFields(raw, RING_FIELDS, stepLabel)
      return Object.freeze({
        ...base,
        pattern,
        count: readBoundedNumber(raw.count, `${stepLabel} count`, {
          integer: true,
          minimum: 0,
        }),
        radius: readBoundedNumber(raw.radius, `${stepLabel} radius`, {
          minimum: 0,
          exclusiveMinimum: true,
        }),
        startAngle: readBoundedNumber(
          raw.startAngle,
          `${stepLabel} startAngle`,
          { minimum: -Infinity },
        ),
        angleStep: readBoundedNumber(raw.angleStep, `${stepLabel} angleStep`, {
          minimum: -Infinity,
        }),
      })
    }
    case 'attached': {
      assertKnownFields(raw, ATTACHED_FIELDS, stepLabel)
      return Object.freeze({
        ...base,
        pattern,
        source: assertNonEmptyString(raw.source, `${stepLabel} source`),
      })
    }
    default:
      throw new TypeError(`${stepLabel} pattern "${pattern}" is unknown`)
  }
}

/**
 * Read and validate the placement steps of a prop definition. Returns a frozen
 * list (in declaration order; `PropPlacer` sorts every step by `order`).
 *
 * @param definition Frozen prop definition.
 * @returns Frozen normalized steps.
 */
export function readPropSteps(definition: {
  id: string
  generation?: GenerationInput | null
}): readonly PropStep[] {
  const raw = definition.generation!.placement!
  const label = `Definition "${definition.id}" placement`
  assertPlainObject(raw, label)
  assertKnownFields(raw, PLACEMENT_FIELDS, label)
  if (raw.steps === undefined || raw.steps === null) {
    return Object.freeze([])
  }
  if (!Array.isArray(raw.steps)) {
    throw new TypeError(`${label} steps must be an array`)
  }
  return Object.freeze(
    raw.steps.map((step, index) => readStep(step, index, label)),
  )
}

/** Draw an integer count; a fixed range consumes no random draw. */
function drawCount(rng: GenerationRng, range: Range) {
  return range.min === range.max ? range.min : rng.int(range.min, range.max)
}

/** Draw a float range; a fixed range consumes no random draw. */
function drawRange(rng: GenerationRng, range: Range) {
  return range.min === range.max ? range.min : rng.range(range.min, range.max)
}

/** Compact deterministic coordinate used in prop instance ids. */
function formatCoordinate(value: number) {
  return String(Number(value.toFixed(4)))
}

function resolveDimensions(
  definition: PlaceableDefinition,
  { scale, size }: Pick<Placement, 'scale' | 'size'>,
): Dimensions {
  const base = definition.dimensions
  if (size !== undefined) {
    return { width: size, height: size, depth: size }
  }
  const factor = scale === undefined ? 1 : scale
  return {
    width: base.width * factor,
    height: base.height * factor,
    depth: base.depth * factor,
  }
}

/** Where and how one prop is created. */
interface Placement {
  x: number
  z: number
  alongX?: boolean
  variant?: number
  scale?: number
  size?: number
}

const INDESTRUCTIBLE = Object.freeze({
  destructible: false,
  maxHp: 0,
  score: 0,
})

function createPropColliders(
  definition: PlaceableDefinition,
  id: string,
  dimensions: Dimensions,
  x: number,
  z: number,
): ColliderData[] {
  // Set on every prop definition.
  const collision = definition.collision!
  const explosive = definition.explosive === true
  const destructibility = definition.destructibility ?? INDESTRUCTIBLE
  const { maxHp } = destructibility
  return [
    {
      kind: collision.kind,
      map: collision.map,
      structureId: id,
      minx: x - dimensions.width / 2,
      maxx: x + dimensions.width / 2,
      miny: 0,
      maxy: dimensions.height,
      minz: z - dimensions.depth / 2,
      maxz: z + dimensions.depth / 2,
      alive: true,
      solid: collision.solid,
      destructible: destructibility.destructible,
      explosive,
      hp: maxHp,
      maxhp: maxHp,
      score: destructibility.score,
    },
  ]
}

/**
 * Placer of the legacy props on the free tiles of the occupancy grid
 * (legacy `genWorld` L935-977).
 *
 * The free list is built lazily on the first `takeSpot` call: every tile of
 * `j = 1..MAP-2`, `i = 1..MAP-2` with `occ === 0` (row-major), shuffled once
 * by `rng.shuffle`. `takeSpot(minRadius)` scans the shuffled list from `k = 0`
 * on every call, skips consumed entries, rejects tiles closer than
 * `minRadius` to the centre, marks the tile `OCCUPANCY.ACCESSORY` and
 * consumes it.
 */
export class PropPlacer {
  #occupancy: Int8Array
  #rng: GenerationRng
  #registry: StructureRegistry
  #seedHex: string
  #themeId: string
  #freeShuffled: { i: number; j: number }[] | null = null

  /**
   * @param options.occupancy Occupancy grid, mutated in place.
   */
  constructor({
    occupancy,
    rng,
    registry,
    seedHex,
    themeId,
  }: {
    occupancy: Int8Array
    rng: GenerationRng
    registry: StructureRegistry
    seedHex: string
    themeId: string
  }) {
    this.#occupancy = occupancy
    this.#rng = rng
    this.#registry = registry
    this.#seedHex = seedHex
    this.#themeId = themeId
  }

  /**
   * Place every prop of every entry, in the legacy accessory order: all the
   * steps of the entries are merged and sorted by `order` (stable).
   *
   * @param pendingProps
   *   Props collected while the buildings were rolled (legacy
   *   `WORLD.pendingCrates`), consumed by the `attached` steps.
   */
  placeAll(
    entries: readonly {
      definition: PlaceableDefinition
      steps: readonly PropStep[]
    }[],
    pendingProps: readonly PendingProp[] = [],
  ): Prop[] {
    const steps: {
      definition: PlaceableDefinition
      step: PropStep
      index: number
    }[] = []
    for (const entry of entries) {
      for (const step of entry.steps) {
        steps.push({ definition: entry.definition, step, index: steps.length })
      }
    }
    const ordered = steps
      .slice()
      .sort(
        (first, second) =>
          first.step.order - second.step.order || first.index - second.index,
      )

    const props: Prop[] = []
    for (const { definition, step } of ordered) {
      switch (step.pattern) {
        case 'free-spot':
          this.#placeFreeSpots(definition, step, props)
          break
        case 'rows':
          this.#placeRows(definition, step, props)
          break
        case 'road-line':
          this.#placeRoadLine(definition, step, props)
          break
        case 'ring':
          this.#placeRing(definition, step, props)
          break
        case 'attached':
          this.#placeAttached(definition, step, pendingProps, props)
          break
        default:
          throw new TypeError(
            `Definition "${definition.id}" placement pattern "${(step as PropStepInput).pattern}" is unknown`,
          )
      }
    }
    return props
  }

  /**
   * Take one free tile at least `minRadius` from the centre, mark it
   * `ACCESSORY` and consume it (legacy `takeSpot`).
   */
  takeSpot(minRadius: number): Spot | null {
    const free = this.#freeSpots()
    for (let k = 0; k < free.length; k++) {
      const entry = free[k]
      if (entry.i < 0) continue
      const x = (entry.i + 0.5 - MAP_SIZE / 2) * TILE_SIZE
      const z = (entry.j + 0.5 - MAP_SIZE / 2) * TILE_SIZE
      if (Math.hypot(x, z) < minRadius) continue
      free[k] = { i: -1, j: -1 }
      this.#occupancy[entry.j * MAP_SIZE + entry.i] = OCCUPANCY.ACCESSORY
      return { x, z, i: entry.i, j: entry.j }
    }
    return null
  }

  #freeSpots() {
    if (this.#freeShuffled === null) {
      const free: { i: number; j: number }[] = []
      for (let j = 1; j < MAP_SIZE - 1; j++) {
        for (let i = 1; i < MAP_SIZE - 1; i++) {
          if (this.#occupancy[j * MAP_SIZE + i] === OCCUPANCY.FREE) {
            free.push({ i, j })
          }
        }
      }
      this.#freeShuffled = this.#rng.shuffle(free)
    }
    return this.#freeShuffled
  }

  #placeFreeSpots(
    definition: PlaceableDefinition,
    step: FreeSpotStep,
    props: Prop[],
  ) {
    const rng = this.#rng
    if (step.rerollCount) {
      // Legacy `for(i=0;i<rng.int(min,max);i++)`: the count expression is
      // re-evaluated on every loop test, so the range is drawn once per
      // iteration (and once more on the failing test).
      for (let index = 0; index < drawCount(rng, step.count); index++) {
        this.#placeFreeSpot(definition, step, props)
      }
      return
    }
    const count = drawCount(rng, step.count)
    for (let index = 0; index < count; index++) {
      this.#placeFreeSpot(definition, step, props)
    }
  }

  #placeFreeSpot(
    definition: PlaceableDefinition,
    step: FreeSpotStep,
    props: Prop[],
  ) {
    const rng = this.#rng
    const spot = this.takeSpot(step.minRadius)
    if (spot === null) return
    const alongX =
      step.alongXChance === undefined
        ? undefined
        : rng.chance(step.alongXChance)
    let variant
    if (step.variant !== undefined) {
      const variants = Array.from({ length: step.variant }, (_, i) => i)
      variant = rng.pick(variants)
    }
    const scale =
      step.scale === undefined ? undefined : drawRange(rng, step.scale)
    const size = step.size === undefined ? undefined : drawRange(rng, step.size)
    props.push(
      this.#create(definition, {
        x: spot.x,
        z: spot.z,
        alongX,
        variant,
        scale,
        size,
      }),
    )
    if (step.companion !== undefined) {
      this.#placeCompanion(definition, step.companion, spot, props)
    }
  }

  #placeCompanion(
    definition: PlaceableDefinition,
    companion: Companion,
    spot: Spot,
    props: Prop[],
  ) {
    const rng = this.#rng
    if (!rng.chance(companion.chance)) return
    const x = spot.x + rng.range(companion.offsetX.min, companion.offsetX.max)
    const z = spot.z + rng.range(companion.offsetZ.min, companion.offsetZ.max)
    const limit = WORLD_HALF_EXTENT - companion.margin
    if (Math.abs(x) >= limit || Math.abs(z) >= limit) return
    const size = drawRange(rng, companion.size)
    props.push(this.#create(definition, { x, z, size }))
  }

  #placeRows(definition: PlaceableDefinition, step: RowsStep, props: Prop[]) {
    const rng = this.#rng
    for (let row = 0; row < step.rows; row++) {
      const spot = this.takeSpot(step.minRadius)
      if (spot === null) continue
      const alongX = rng.chance(step.alongXChance)
      const count = drawCount(rng, step.count)
      for (let index = 0; index < count; index++) {
        const x = spot.x + (alongX ? index * step.spacing : 0)
        const z = spot.z + (alongX ? 0 : index * step.spacing)
        const limit = WORLD_HALF_EXTENT - step.margin
        if (Math.abs(x) > limit || Math.abs(z) > limit) break
        props.push(this.#create(definition, { x, z, alongX }))
      }
    }
  }

  #placeRoadLine(
    definition: PlaceableDefinition,
    step: RoadLineStep,
    props: Prop[],
  ) {
    const { from, to, step: increment } = step.line
    for (let i = from; i <= to; i += increment) {
      const road = (i + 0.5 - MAP_SIZE / 2) * TILE_SIZE
      for (const point of step.placements) {
        const x =
          point.x.kind === 'road' ? road + point.x.offset : point.x.value
        const z =
          point.z.kind === 'road' ? road + point.z.offset : point.z.value
        props.push(this.#create(definition, { x, z }))
      }
    }
  }

  #placeRing(definition: PlaceableDefinition, step: RingStep, props: Prop[]) {
    for (let index = 0; index < step.count; index++) {
      const angle = index * step.angleStep + step.startAngle
      props.push(
        this.#create(definition, {
          x: Math.cos(angle) * step.radius,
          z: Math.sin(angle) * step.radius,
        }),
      )
    }
  }

  #placeAttached(
    definition: PlaceableDefinition,
    step: AttachedStep,
    pendingProps: readonly PendingProp[],
    props: Prop[],
  ) {
    for (const pending of pendingProps) {
      if (pending.source !== step.source) continue
      if (
        pending.definitionId !== undefined &&
        pending.definitionId !== definition.id
      ) {
        continue
      }
      props.push(
        this.#create(definition, {
          x: pending.x,
          z: pending.z,
          size: pending.size,
        }),
      )
    }
  }

  #create(
    definition: PlaceableDefinition,
    { x, z, alongX, variant, scale, size }: Placement,
  ): Prop {
    const dimensions = resolveDimensions(definition, { scale, size })
    const oriented =
      alongX === false
        ? {
            width: dimensions.depth,
            height: dimensions.height,
            depth: dimensions.width,
          }
        : dimensions
    const id = `${definition.id}-${this.#seedHex}-${this.#themeId}-${formatCoordinate(x)}-${formatCoordinate(z)}`
    const colliders = createPropColliders(definition, id, oriented, x, z)
    const overrides: StructureOverrides = {
      id,
      position: { x, y: 0, z },
      dimensions: oriented,
      footprint: { width: oriented.width, depth: oriented.depth },
      colliders,
    }
    if (variant !== undefined) {
      overrides.metadata = { ...definition.metadata, variant }
    }
    // The placer only receives prop definitions.
    return this.#registry.create(definition.id, overrides) as Prop
  }
}
