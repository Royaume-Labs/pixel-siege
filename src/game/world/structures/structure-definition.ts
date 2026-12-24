import { deepFreeze } from '../../../shared/utils/deep-freeze.ts'
import { hashSeed } from '../../core/rng.ts'
import type { Collider, ColliderData } from '../collision/collider.ts'
import type { OpeningSpecInput } from '../opening-spec.ts'
import type { PropStepInput } from '../prop-placement.ts'
import { readOpeningSpec } from '../opening-spec.ts'
import {
  STRUCTURE_CATEGORIES,
  type StructureCategory,
} from '../world-constants.ts'
import {
  readBuildingFields,
  type BuildingFields,
  type BuildingFieldsInput,
} from './building.ts'
import {
  readPropFields,
  type PropFields,
  type PropFieldsInput,
} from './prop.ts'
import {
  assertNonEmptyString,
  assertNonNegativeNumber,
  assertPlainObject,
  readAssetId,
  readConfigColliders,
  readDimensions,
  readFootprint,
  readRecord,
  type Dimensions,
  type Footprint,
} from './structure-config.ts'

const KNOWN_CATEGORIES = new Set<string>(Object.values(STRUCTURE_CATEGORIES))

export interface Range {
  min: number
  max: number
}

/** `generation.placement`: validated by the generator and the prop placer. */
export interface PlacementInput {
  tiles?: { width?: Range; depth?: Range } | null
  height?: Range
  inset?: number
  clearance?: number
  margin?: number
  minRadius?: number
  chestSpots?: {
    min?: number
    max?: number
    inset?: number
    centerGap?: number
  } | null
  openings?: OpeningSpecInput | null
  steps?: readonly PropStepInput[] | null
}

export interface GenerationInput {
  weight?: number
  themes?: readonly string[] | null
  placement?: Readonly<PlacementInput> | null
}

export interface Generation {
  weight: number
  themes: readonly string[] | null
  placement: Readonly<PlacementInput>
}

/** Raw definition data. */
export interface StructureDefinitionInput
  extends BuildingFieldsInput, PropFieldsInput {
  id: string
  name?: string
  category: string
  dimensions: Dimensions
  footprint?: Footprint | null
  assetId?: string | null
  metadata?: Readonly<Record<string, unknown>> | null
  colliders?: readonly Partial<ColliderData>[] | null
  generation?: GenerationInput | null
  version?: string
}

/**
 * Frozen normalized definition. The building fields are set on buildings only,
 * the prop fields on props only.
 */
export interface StructureDefinition
  extends Partial<BuildingFields>, Partial<PropFields> {
  id: string
  name: string
  category: StructureCategory
  dimensions: Readonly<Dimensions>
  footprint: Readonly<Footprint>
  assetId: string | null
  metadata: Readonly<Record<string, unknown>>
  colliders: readonly Collider[]
  generation: Readonly<Generation>
  version: string
}

/** Placement constraints applied when the definition is picked by a generator. */
const DEFAULT_PLACEMENT: Readonly<PlacementInput> = Object.freeze({})

/**
 * Prefix of the derived definition version. Bump it only when the
 * canonicalization itself changes, never to force a mismatch.
 */
const DEFINITION_VERSION_PREFIX = 'v1-'

/** Fields shared by every definition. */
export const COMMON_DEFINITION_FIELDS = Object.freeze([
  'id',
  'name',
  'category',
  'dimensions',
  'footprint',
  'assetId',
  'metadata',
  'colliders',
  'generation',
  'version',
])

/** Building-only fields of a definition. */
export const BUILDING_DEFINITION_FIELDS = Object.freeze([
  'wallThickness',
  'modules',
  'openings',
  'structural',
  'interior',
  'exterior',
])

/** Prop-only fields of a definition. */
export const PROP_DEFINITION_FIELDS = Object.freeze([
  'collision',
  'interaction',
  'destructibility',
  'explosive',
  'explosion',
  'environmentKind',
])

/**
 * Canonical JSON of plain definition data: object keys sorted recursively,
 * arrays kept in order, `undefined` entries dropped like `JSON.stringify`.
 * Two definitions with the same data always serialize to the same string.
 */
function canonicalize(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) {
    return `[${value.map((entry) => (entry === undefined ? 'null' : canonicalize(entry))).join(',')}]`
  }
  const record = value as Record<string, unknown>
  const keys = Object.keys(record)
    .filter((key) => record[key] !== undefined)
    .sort()
  return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalize(record[key])}`).join(',')}}`
}

/**
 * Derive the version of a definition from its normalized content: a stable
 * FNV-1a hash of its canonical JSON. Any change to the data of a definition,
 * placement rules included, changes its version, so a save that recorded the
 * version of the definitions it was generated with can refuse to load against
 * a registry whose definitions drifted.
 *
 * @param definition Normalized definition data (without `version`).
 * @returns `v1-<hex>` version string.
 */
export function computeDefinitionVersion(
  definition: object & { version?: unknown },
): string {
  const { version: _ignored, ...rest } = definition
  return `${DEFINITION_VERSION_PREFIX}${hashSeed(canonicalize(rest)).toString(16).padStart(8, '0')}`
}

/**
 * Verify that a definition still matches the version a save recorded.
 *
 * @param definition Frozen definition from a registry.
 * @param expectedVersion Version stored by the save.
 * @returns The definition when the versions match.
 * @throws Error When the definition drifted since the save was written.
 */
export function verifyDefinitionVersion<
  T extends { id?: unknown; version?: unknown },
>(definition: T, expectedVersion: string): T {
  assertPlainObject(definition, 'Structure definition')
  const id = assertNonEmptyString(definition.id, 'Structure definition id')
  const expected = assertNonEmptyString(
    expectedVersion,
    `Saved version of definition "${id}"`,
  )
  if (typeof definition.version !== 'string') {
    throw new TypeError(`Definition "${id}" has no derived version`)
  }
  if (definition.version !== expected) {
    throw new Error(
      `Definition "${id}" version mismatch: save expects ${expected}, registry has ${definition.version}`,
    )
  }
  return definition
}

/**
 * Read the generation selection data of a definition: relative weight, the
 * themes allowed to pick it (null means every theme) and read-only placement
 * constraints the future generator will honour.
 */
function readGeneration(
  value: GenerationInput | null | undefined,
  label: string,
): Readonly<Generation> {
  if (value === undefined || value === null) {
    return deepFreeze({ weight: 1, themes: null, placement: DEFAULT_PLACEMENT })
  }
  assertPlainObject(value, label)

  const weight =
    value.weight === undefined
      ? 1
      : assertNonNegativeNumber(value.weight, `${label} weight`)

  let themes: string[] | null = null
  if (value.themes !== undefined && value.themes !== null) {
    if (!Array.isArray(value.themes)) {
      throw new TypeError(`${label} themes must be an array of theme ids`)
    }
    const seen = new Set<string>()
    themes = value.themes.map((theme: unknown, index: number) => {
      const id = assertNonEmptyString(theme, `${label} themes[${index}]`)
      if (seen.has(id)) {
        throw new Error(`${label} themes must not contain duplicates`)
      }
      seen.add(id)
      return id
    })
  }

  const placement = readRecord(value.placement, `${label} placement`)
  // The opening spec is validated when the definition is registered, so an
  // inconsistent spec (e.g. `head <= sill`) is refused before any world using
  // the definition is generated.
  readOpeningSpec(placement.openings, `${label} placement openings`)

  return deepFreeze({
    weight,
    themes,
    placement,
  })
}

/**
 * Validate and normalize a structure definition from plain data.
 *
 * The result is a deeply frozen description of a building or prop type: its
 * identity, category, dimensions and footprint, the category-specific config
 * (`Building` or `Prop` fields), the collider descriptors of the type, the
 * optional visual asset id, its metadata and its generation selection data.
 * The input is never mutated nor frozen.
 *
 * The category fields go through the same readers as `Building` and `Prop`,
 * so a definition accepts exactly what the matching class accepts and the
 * error messages stay consistent.
 *
 * @param input Raw definition data.
 * @returns Frozen definition.
 */
export function createStructureDefinition(
  input: StructureDefinitionInput,
): Readonly<StructureDefinition> {
  assertPlainObject(input, 'Structure definition')
  const id = assertNonEmptyString(input.id, 'Structure definition id')
  const label = `Structure definition "${id}"`

  const name =
    input.name === undefined
      ? id
      : assertNonEmptyString(input.name, `${label} name`)

  const { category } = input
  if (!KNOWN_CATEGORIES.has(category)) {
    throw new TypeError(
      `${label} category must be one of ${[...KNOWN_CATEGORIES].join(', ')}`,
    )
  }

  const categoryFields =
    category === STRUCTURE_CATEGORIES.BUILDING
      ? BUILDING_DEFINITION_FIELDS
      : PROP_DEFINITION_FIELDS
  const allowedFields = new Set([
    ...COMMON_DEFINITION_FIELDS,
    ...categoryFields,
  ])
  for (const key of Object.keys(input)) {
    if (!allowedFields.has(key)) {
      throw new TypeError(
        `${label} has an unknown field "${key}" for its category`,
      )
    }
  }

  const dimensions = readDimensions(input.dimensions, `${label} dimensions`)
  const footprint = readFootprint(
    input.footprint,
    `${label} footprint`,
    dimensions,
  )

  const fields =
    category === STRUCTURE_CATEGORIES.BUILDING
      ? readBuildingFields(input, label)
      : readPropFields(input, label)

  const normalized = {
    id,
    name,
    // Checked against the known categories above.
    category: category as StructureCategory,
    dimensions,
    footprint,
    assetId: readAssetId(input.assetId, `${label} assetId`),
    metadata: readRecord(input.metadata, `${label} metadata`),
    colliders: readConfigColliders(input.colliders, `${label} colliders`),
    generation: readGeneration(input.generation, `${label} generation`),
    ...fields,
  }

  const version = computeDefinitionVersion(normalized)
  if (input.version !== undefined && input.version !== version) {
    throw new Error(
      `${label} version is derived from its content: expected ${version}, got ${String(input.version)}`,
    )
  }

  return deepFreeze({ ...normalized, version })
}
