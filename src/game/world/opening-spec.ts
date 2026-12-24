import {
  assertKnownFields,
  assertPlainObject,
  readBoundedNumber,
} from './structures/structure-config.ts'

/**
 * Opening spec of a building definition: the doors, windows and gaps the
 * generator rolls into the walls of an instance (`generation.placement.
 * openings`). The reader is shared by `createStructureDefinition()` (so an
 * invalid spec is refused when the definition is registered, not later when
 * a world is generated) and by `WorldGenerator` (which rolls the spec).
 */

/** Legacy `sideOpenings` defaults, applied when the spec leaves them out. */
export const DEFAULT_DOOR_WIDTH = 2.2
export const DEFAULT_DOOR_HEIGHT = 2.5
export const DEFAULT_WINDOW_WIDTH = 1.7
export const DEFAULT_SILL = 1.0
export const DEFAULT_HEAD = 2.2

type Range = Readonly<{ min: number; max: number }>

export interface GapsSpec {
  chance: number
  start: Range
  length: Range
  spacing: Range
  edge: number
  stop: number
}

/** Raw `generation.placement.openings` of a definition. */
export interface OpeningSpecInput {
  doors?: number
  doorWidth?: number
  doorHeight?: number
  windows?: number | Range | null
  windowWidth?: number
  sill?: number
  head?: number
  gaps?: Partial<GapsSpec> | null
}

/** Normalized opening spec; `null` fields fall back to the defaults above. */
export interface OpeningSpec {
  doors?: number
  doorWidth: number | null
  doorHeight: number | null
  windows: Range | null
  windowWidth: number | null
  sill: number | null
  head: number | null
  gaps: Readonly<GapsSpec> | null
}

const RANGE_FIELDS = Object.freeze(['min', 'max'])
const OPENINGS_FIELDS = Object.freeze([
  'doors',
  'doorWidth',
  'doorHeight',
  'windows',
  'windowWidth',
  'sill',
  'head',
  'gaps',
])
const GAPS_FIELDS = Object.freeze([
  'chance',
  'start',
  'length',
  'spacing',
  'edge',
  'stop',
])
const WINDOW_COUNT_FIELDS = Object.freeze(['min', 'max'])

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

function readWindowCount(
  raw: OpeningSpecInput['windows'],
  label: string,
): Range | null {
  if (raw === undefined || raw === null) return null
  if (typeof raw === 'number') {
    return Object.freeze({
      min: readBoundedNumber(raw, label, { integer: true, minimum: 0 }),
      max: readBoundedNumber(raw, label, { integer: true, minimum: 0 }),
    })
  }
  assertPlainObject(raw, label)
  assertKnownFields(raw, WINDOW_COUNT_FIELDS, label)
  if (raw.min === undefined || raw.max === undefined) {
    throw new TypeError(`${label} must define min and max`)
  }
  const min = readBoundedNumber(raw.min, `${label} min`, {
    integer: true,
    minimum: 0,
  })
  const max = readBoundedNumber(raw.max, `${label} max`, {
    integer: true,
    minimum: 0,
  })
  if (max < min) {
    throw new RangeError(`${label} max must be greater than or equal to min`)
  }
  return Object.freeze({ min, max })
}

function readGaps(
  raw: OpeningSpecInput['gaps'],
  label: string,
): Readonly<GapsSpec> | null {
  if (raw === undefined || raw === null) return null
  assertPlainObject(raw, label)
  assertKnownFields(raw, GAPS_FIELDS, label)
  const chance =
    raw.chance === undefined
      ? 0.5
      : readBoundedNumber(raw.chance, `${label} chance`, { minimum: 0 })
  if (chance > 1) {
    throw new RangeError(`${label} chance must be between 0 and 1`)
  }
  const range = (
    value: Range | undefined,
    name: string,
    fallback: number,
    options = { minimum: 0 },
  ) =>
    value === undefined
      ? Object.freeze({ min: fallback, max: fallback })
      : readRange(value, `${label} ${name}`, options)
  return Object.freeze({
    chance,
    start: range(raw.start, 'start', 0.3),
    length: range(raw.length, 'length', 1.6),
    spacing: range(raw.spacing, 'spacing', 0.5),
    edge:
      raw.edge === undefined
        ? 0.2
        : readBoundedNumber(raw.edge, `${label} edge`, { minimum: 0 }),
    stop:
      raw.stop === undefined
        ? 1.2
        : readBoundedNumber(raw.stop, `${label} stop`, { minimum: 0 }),
  })
}

/**
 * Read the opening spec of a definition: the doors, windows and gaps cut into
 * the walls of an instance. `null` means solid walls with no opening. When
 * only `sill` or only `head` is provided, it is compared against the default
 * value the roll uses for the missing bound.
 *
 * @param raw Raw `generation.placement.openings` value.
 * @param label Label of the enclosing field, used in error messages.
 * @returns Frozen normalized spec, or null when absent.
 * @throws TypeError|RangeError When the spec is malformed or `head <= sill`.
 */
export function readOpeningSpec(
  input: unknown,
  label: string,
): Readonly<OpeningSpec> | null {
  if (input === undefined || input === null) return null
  assertPlainObject(input, label)
  // Checked as a plain object above; each field is validated below.
  const raw = input as OpeningSpecInput
  assertKnownFields(raw, OPENINGS_FIELDS, label)

  const gaps = readGaps(raw.gaps, `${label} gaps`)
  const windows = readWindowCount(raw.windows, `${label} windows`)
  if (gaps !== null && (windows !== null || raw.doors !== undefined)) {
    throw new TypeError(`${label} cannot combine gaps with doors or windows`)
  }
  if (gaps !== null) {
    return Object.freeze({
      doors: 0,
      doorWidth: 0,
      doorHeight: null,
      windows: null,
      windowWidth: null,
      sill: null,
      head: null,
      gaps,
    })
  }
  const doors =
    raw.doors === undefined
      ? 0
      : readBoundedNumber(raw.doors, `${label} doors`, {
          integer: true,
          minimum: 0,
        })
  if (doors > 4) {
    throw new RangeError(`${label} doors must be at most 4`)
  }
  const optional = (
    value: number | undefined,
    name: string,
    options: Parameters<typeof readBoundedNumber>[2],
  ) =>
    value === undefined
      ? null
      : readBoundedNumber(value, `${label} ${name}`, options)
  const doorWidth = optional(raw.doorWidth, 'doorWidth', {
    minimum: 0,
    exclusiveMinimum: true,
  })
  const doorHeight = optional(raw.doorHeight, 'doorHeight', {
    minimum: 0,
    exclusiveMinimum: true,
  })
  const windowWidth = optional(raw.windowWidth, 'windowWidth', {
    minimum: 0,
    exclusiveMinimum: true,
  })
  const sill = optional(raw.sill, 'sill', { minimum: 0 })
  const head = optional(raw.head, 'head', { minimum: 0 })
  const effectiveSill = sill ?? DEFAULT_SILL
  const effectiveHead = head ?? DEFAULT_HEAD
  if (effectiveHead <= effectiveSill) {
    throw new RangeError(
      `${label} head must be greater than sill (sill ${effectiveSill}, head ${effectiveHead})`,
    )
  }
  return Object.freeze({
    doors,
    doorWidth,
    doorHeight,
    windows,
    windowWidth,
    sill,
    head,
    gaps: null,
  })
}
