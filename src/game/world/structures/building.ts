import {
  ENTRANCE_STATES,
  OPENING_SIDES,
  OPENING_TYPES,
  STRUCTURE_CATEGORIES,
  type EntranceState,
  type OpeningSide,
  type OpeningType,
} from '../world-constants.ts'
import {
  Structure,
  type StructureConfig,
  type StructureState,
} from './structure.ts'
import {
  assertNonEmptyString,
  assertNonNegativeNumber,
  assertPlainObject,
  assertPositiveNumber,
  readOptionalRecord,
  readPlainData,
  readRecord,
} from './structure-config.ts'

/** Legacy thin wall thickness, used when a config omits `wallThickness`. */
const DEFAULT_WALL_THICKNESS = 0.5

const OPENING_TYPE_VALUES: readonly string[] = Object.values(OPENING_TYPES)
const ENTRANCE_STATE_VALUES: readonly string[] = Object.values(ENTRANCE_STATES)

/**
 * A module of a building: declared by its definition (parapet, rubble…) or
 * emitted by the generator (wall, roof…). Each kind uses its own fields.
 */
export interface BuildingModule {
  kind: string
  side?: string
  axis?: string
  x?: number
  z?: number
  fixed?: number
  start?: number
  end?: number
  bottom?: number
  top?: number
  width?: number
  height?: number
  depth?: number
  size?: number
  thickness?: number
  offset?: number
  inset?: number
  edgeInset?: number
  chance?: number
  sideChance?: number
  spread?: number
  prop?: string
  count?: number | { min: number; max: number }
  extraHeight?: number
  doorWidth?: number
  doorHeight?: number
  door?: Readonly<{
    min?: number
    margin?: number
    start?: number
    end?: number
    height?: number
  }>
  minDepth?: number
  thicknessRatio?: number
  shrink?: number
  lengthMin?: number
  lengthMax?: number
  heightMin?: number
  heightMax?: number
  depthMin?: number
  depthMax?: number
  expand?: Readonly<{ width?: number; depth?: number }>
  bands?: readonly Readonly<{ z: number; depth: number }>[]
}

/** Opening as declared in a config; validated on construction. */
export interface OpeningInput {
  side: string
  start: number
  end: number
  type: string
  height?: number | null
  sill?: number | null
  head?: number | null
}

/** Validated opening of a wall. */
export interface Opening {
  side: OpeningSide
  start: number
  end: number
  type: OpeningType
  height: number | null
  sill: number | null
  head: number | null
}

/** Runtime access point of a door opening. */
export interface Entrance {
  id: string
  side: OpeningSide
  start: number
  end: number
  height: number | null
  state: EntranceState
}

/** Roof of a building definition: one slab, or bands when `bands` is set. */
export interface RoofInput {
  expand?: { width?: number; depth?: number } | null
  thickness: number
  beforeDecor?: boolean
  bands?: { strip: number; middle: number; overhang: number } | null
}

export interface BuildingStructural {
  roof?: RoofInput | null
  [key: string]: unknown
}

/** Building fields as declared in a config or definition. */
export interface BuildingFieldsInput {
  wallThickness?: number
  modules?: readonly BuildingModule[]
  openings?: readonly OpeningInput[]
  structural?: BuildingStructural
  interior?: Readonly<Record<string, unknown>> | null
  exterior?: Readonly<Record<string, unknown>> | null
}

/** Normalized building fields. */
export interface BuildingFields {
  wallThickness: number
  modules: readonly BuildingModule[]
  openings: readonly Opening[]
  structural: Readonly<BuildingStructural>
  interior: Readonly<Record<string, unknown>> | null
  exterior: Readonly<Record<string, unknown>> | null
}

export type BuildingConfig = StructureConfig & BuildingFieldsInput

function readWallThickness(value: number | null | undefined, label: string) {
  if (value === undefined || value === null) return DEFAULT_WALL_THICKNESS
  return assertPositiveNumber(value, `${label} wallThickness`)
}

function readModules(
  value: readonly BuildingModule[] | null | undefined,
  label: string,
): readonly BuildingModule[] {
  if (value === undefined || value === null) return Object.freeze([])
  if (!Array.isArray(value)) {
    throw new TypeError(`${label} modules must be an array`)
  }
  return Object.freeze(
    value.map((module, index) => {
      const moduleLabel = `${label} module #${index}`
      assertPlainObject(module, moduleLabel)
      assertNonEmptyString(module.kind, `${moduleLabel} kind`)
      return readPlainData(module, moduleLabel)
    }),
  )
}

function readOptionalLength(
  value: number | null | undefined,
  label: string,
  check: (value: number, label: string) => number,
) {
  if (value === undefined || value === null) return null
  return check(value, label)
}

function readOpening(
  value: OpeningInput,
  index: number,
  label: string,
): Opening {
  const openingLabel = `${label} opening #${index}`
  assertPlainObject(value, openingLabel)
  if (!(OPENING_SIDES as readonly string[]).includes(value.side)) {
    throw new TypeError(
      `${openingLabel} side must be one of ${OPENING_SIDES.join(', ')}`,
    )
  }
  if (!Number.isFinite(value.start) || value.start < 0) {
    throw new TypeError(
      `${openingLabel} start must be a finite number greater than or equal to 0`,
    )
  }
  if (!Number.isFinite(value.end) || value.end <= value.start) {
    throw new TypeError(
      `${openingLabel} end must be a finite number greater than start`,
    )
  }
  if (!OPENING_TYPE_VALUES.includes(value.type)) {
    throw new TypeError(
      `${openingLabel} type must be one of ${OPENING_TYPE_VALUES.join(', ')}`,
    )
  }
  const height = readOptionalLength(
    value.height,
    `${openingLabel} height`,
    assertPositiveNumber,
  )
  const sill = readOptionalLength(
    value.sill,
    `${openingLabel} sill`,
    assertNonNegativeNumber,
  )
  const head = readOptionalLength(
    value.head,
    `${openingLabel} head`,
    assertNonNegativeNumber,
  )
  if (sill !== null && head !== null && head <= sill) {
    throw new TypeError(`${openingLabel} head must be greater than sill`)
  }
  return Object.freeze({
    // Both checked against the known values above.
    side: value.side as OpeningSide,
    start: value.start,
    end: value.end,
    type: value.type as OpeningType,
    height,
    sill,
    head,
  })
}

function readOpenings(
  value: readonly OpeningInput[] | null | undefined,
  label: string,
): readonly Opening[] {
  if (value === undefined || value === null) return Object.freeze([])
  if (!Array.isArray(value)) {
    throw new TypeError(`${label} openings must be an array`)
  }
  return Object.freeze(
    value.map((opening, index) => readOpening(opening, index, label)),
  )
}

/**
 * Read and validate the building-specific fields of a config or definition.
 * Shared by the `Building` constructor and the definition normalization so
 * both accept exactly the same building data.
 *
 * @returns Frozen normalized building fields.
 */
export function readBuildingFields(
  config: BuildingFieldsInput,
  label: string,
): Readonly<BuildingFields> {
  return Object.freeze({
    wallThickness: readWallThickness(config.wallThickness, label),
    modules: readModules(config.modules, label),
    openings: readOpenings(config.openings, label),
    structural: readRecord(config.structural, `${label} structural`),
    interior: readOptionalRecord(config.interior, `${label} interior`),
    exterior: readOptionalRecord(config.exterior, `${label} exterior`),
  })
}

/**
 * Entrances are the runtime access points derived from the door openings of
 * the building. Each one starts open, like the legacy wall openings.
 */
function buildEntrances(openings: readonly Opening[]) {
  const entrances: Entrance[] = []
  const doorCounts = new Map<string, number>()
  for (const opening of openings) {
    if (opening.type !== OPENING_TYPES.DOOR) continue
    const index = doorCounts.get(opening.side) ?? 0
    doorCounts.set(opening.side, index + 1)
    entrances.push({
      id: `door-${opening.side}-${index}`,
      side: opening.side,
      start: opening.start,
      end: opening.end,
      height: opening.height,
      state: ENTRANCE_STATES.OPEN,
    })
  }
  return entrances
}

/**
 * A building placed in the world: a `Structure` that also exposes its own
 * configuration, modules, openings, entrances (access points), structural
 * metadata and interior/exterior data.
 *
 * There is one class for every building type: a house, a warehouse or a
 * bunker is a `Building` instance built from its own config or definition.
 */
export class Building extends Structure {
  static category = STRUCTURE_CATEGORIES.BUILDING

  #wallThickness: number
  #modules: readonly BuildingModule[]
  #openings: readonly Opening[]
  #structural: Readonly<BuildingStructural>
  #interior: Readonly<Record<string, unknown>> | null
  #exterior: Readonly<Record<string, unknown>> | null
  #entrances: Entrance[]
  #entrancesById: Map<string, Entrance>

  /**
   * @param config Common structure config plus the building fields.
   * @param config.wallThickness Positive wall thickness, 0.5 by default.
   * @param config.modules Read-only module descriptors: plain
   *   objects with at least a non-empty `kind` (`wall`, `floor`, `roof`,
   *   `door`, `window`, `stairs`…).
   * @param config.openings Openings cut into the walls:
   *   `{ side: 'N'|'S'|'E'|'W', start, end, type: 'door'|'window'|'gap', height?, sill?, head? }`.
   * @param config.structural Read-only structural metadata.
   * @param config.interior Read-only interior data.
   * @param config.exterior Read-only exterior data.
   */
  constructor(config: BuildingConfig) {
    super(config)
    const fields = readBuildingFields(config, `Building "${this.id}"`)

    this.#wallThickness = fields.wallThickness
    this.#modules = fields.modules
    this.#openings = fields.openings
    this.#structural = fields.structural
    this.#interior = fields.interior
    this.#exterior = fields.exterior
    this.#entrances = buildEntrances(this.#openings)
    this.#entrancesById = new Map(
      this.#entrances.map((entrance) => [entrance.id, entrance]),
    )
  }

  /** Wall thickness of the building configuration. */
  get wallThickness() {
    return this.#wallThickness
  }

  /** Read-only module descriptors of the building. */
  get modules() {
    return this.#modules
  }

  /** Read-only openings cut into the building walls. */
  get openings() {
    return this.#openings
  }

  /** Read-only structural metadata of the building. */
  get structural() {
    return this.#structural
  }

  /** Read-only interior data of the building, or null. */
  get interior() {
    return this.#interior
  }

  /** Read-only exterior data of the building, or null. */
  get exterior() {
    return this.#exterior
  }

  /**
   * Read-only snapshot of the building access points (one per door opening),
   * with their current open/closed state.
   */
  get entrances(): readonly Readonly<Entrance>[] {
    return Object.freeze(
      this.#entrances.map((entrance) => Object.freeze({ ...entrance })),
    )
  }

  /** Building runtime state: the shared structure state plus the entrances. */
  get state(): Readonly<
    StructureState & {
      entrances: readonly Readonly<Pick<Entrance, 'id' | 'state'>>[]
    }
  > {
    return Object.freeze({
      ...super.state,
      entrances: Object.freeze(
        this.#entrances.map((entrance) =>
          Object.freeze({ id: entrance.id, state: entrance.state }),
        ),
      ),
    })
  }

  /**
   * Look up one access point of the building.
   *
   * @param id Entrance id (`door-N-0`, `door-S-1`…).
   * @returns A read-only snapshot, or null when unknown.
   */
  getEntrance(id: string): Readonly<Entrance> | null {
    const entrance = this.#entrancesById.get(id)
    return entrance === undefined ? null : Object.freeze({ ...entrance })
  }

  /**
   * Change the state of one access point (door state hook for future door
   * systems). The state is per building instance: closing a door on one
   * building never affects another building built from the same config.
   *
   * @param id Entrance id.
   * @param state New access point state.
   * @returns Read-only snapshot of the updated entrance.
   */
  setEntranceState(id: string, state: EntranceState): Readonly<Entrance> {
    if (this.isDisposed) {
      throw new Error('Cannot use a disposed structure')
    }
    if (!ENTRANCE_STATE_VALUES.includes(state)) {
      throw new TypeError(
        `Entrance state must be one of ${ENTRANCE_STATE_VALUES.join(', ')}`,
      )
    }
    const entrance = this.#entrancesById.get(id)
    if (entrance === undefined) {
      throw new RangeError(`Unknown entrance "${String(id)}"`)
    }
    entrance.state = state
    return Object.freeze({ ...entrance })
  }

  /**
   * Release the building runtime state (its access points) then the shared
   * structure resources. Idempotent: disposing twice is safe and silent.
   */
  dispose() {
    if (this.isDisposed) return
    this.#entrances = []
    this.#entrancesById = new Map()
    super.dispose()
  }
}
