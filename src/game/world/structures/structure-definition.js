import { deepFreeze } from '../../../shared/utils/deep-freeze.js'
import { STRUCTURE_CATEGORIES } from '../world-constants.js'
import { readBuildingFields } from './building.js'
import { readPropFields } from './prop.js'
import {
  assertNonEmptyString,
  assertNonNegativeNumber,
  assertPlainObject,
  readAssetId,
  readConfigColliders,
  readDimensions,
  readFootprint,
  readRecord,
} from './structure-config.js'

const KNOWN_CATEGORIES = new Set(Object.values(STRUCTURE_CATEGORIES))

/** Placement constraints applied when the definition is picked by a generator. */
const DEFAULT_PLACEMENT = Object.freeze({})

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
 * Read the generation selection data of a definition: relative weight, the
 * themes allowed to pick it (null means every theme) and read-only placement
 * constraints the future generator will honour.
 */
function readGeneration(value, label) {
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
    themes = value.themes.map((theme, index) => {
      const id = assertNonEmptyString(theme, `${label} themes[${index}]`)
      if (seen.has(id)) {
        throw new Error(`${label} themes must not contain duplicates`)
      }
      seen.add(id)
      return id
    })
  }

  return deepFreeze({
    weight,
    themes,
    placement: readRecord(value.placement, `${label} placement`),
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
export function createStructureDefinition(input) {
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

  return deepFreeze({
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
  })
}
