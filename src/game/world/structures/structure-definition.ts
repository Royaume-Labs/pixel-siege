import { deepFreeze } from '../../../shared/utils/deep-freeze.ts'
import { hashSeed } from '../../core/rng.ts'
import { readOpeningSpec } from '../opening-spec.ts'
import { STRUCTURE_CATEGORIES } from '../world-constants.ts'
import { readBuildingFields } from './building.ts'
import { readPropFields } from './prop.ts'
import {
  assertNonEmptyString,
  assertNonNegativeNumber,
  assertPlainObject,
  readAssetId,
  readConfigColliders,
  readDimensions,
  readFootprint,
  readRecord,
} from './structure-config.ts'

const KNOWN_CATEGORIES = new Set(Object.values(STRUCTURE_CATEGORIES))

/** Placement constraints applied when the definition is picked by a generator. */
const DEFAULT_PLACEMENT = Object.freeze({})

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
function canonicalize(value: any[] | null) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) {
    return `[${value.map((entry) => (entry === undefined ? 'null' : canonicalize(entry))).join(',')}]`
  }
  const keys = Object.keys(value)
    .filter((key) => value[key] !== undefined)
    .sort()
  return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalize(value[key])}`).join(',')}}`
}

/**
 * Derive the version of a definition from its normalized content: a stable
 * FNV-1a hash of its canonical JSON. Any change to the data of a definition,
 * placement rules included, changes its version, so a save that recorded the
 * version of the definitions it was generated with can refuse to load against
 * a registry whose definitions drifted.
 *
 * @param {object} definition Normalized definition data (without `version`).
 * @returns {string} `v1-<hex>` version string.
 */
export function computeDefinitionVersion(definition: object): string {
  const { version: _ignored, ...rest } = definition
  return `${DEFINITION_VERSION_PREFIX}${hashSeed(canonicalize(rest)).toString(16).padStart(8, '0')}`
}

/**
 * Verify that a definition still matches the version a save recorded.
 *
 * @param {object} definition Frozen definition from a registry.
 * @param {string} expectedVersion Version stored by the save.
 * @returns {object} The definition when the versions match.
 * @throws {Error} When the definition drifted since the save was written.
 */
export function verifyDefinitionVersion(definition: object, expectedVersion: string): object {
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
function readGeneration(value: unknown, label: string) {
  if (value === undefined || value === null) {
    return deepFreeze({ weight: 1, themes: null, placement: DEFAULT_PLACEMENT })
  }
  assertPlainObject(value, label)

  const weight =
    value.weight === undefined
      ? 1
      : assertNonNegativeNumber(value.weight, `${label} weight`)

  let themes = null
  if (value.themes !== undefined && value.themes !== null) {
    if (!Array.isArray(value.themes)) {
      throw new TypeError(`${label} themes must be an array of theme ids`)
    }
    const seen = new Set()
    themes = value.themes.map((theme: unknown, index: any) => {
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
 * @param {object} input Raw definition data.
 * @returns {object} Frozen definition.
 */
export function createStructureDefinition(input: object): object {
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
    category,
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
