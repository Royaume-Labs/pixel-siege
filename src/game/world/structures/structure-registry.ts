import { STRUCTURE_CATEGORIES } from '../world-constants.ts'
import { Building } from './building.ts'
import { Prop } from './prop.ts'
import { assertNonEmptyString, assertPlainObject } from './structure-config.ts'
import {
  BUILDING_DEFINITION_FIELDS,
  PROP_DEFINITION_FIELDS,
  createStructureDefinition,
  verifyDefinitionVersion,
} from './structure-definition.ts'

const KNOWN_CATEGORIES = new Set(Object.values(STRUCTURE_CATEGORIES))

/** Instance-level fields every override may replace. */
const COMMON_OVERRIDE_FIELDS = Object.freeze([
  'id',
  'position',
  'rotation',
  'dimensions',
  'footprint',
  'assetId',
  'metadata',
  'colliders',
])

/** Definition identity fields an override may never change. */
const LOCKED_OVERRIDE_FIELDS = Object.freeze([
  'definitionId',
  'category',
  'definitionVersion',
])

/** Filter keys accepted by `list()`. */
const LIST_FILTER_FIELDS = Object.freeze(['category', 'theme'])

function allowedOverrideFields(category: string) {
  return new Set([
    ...COMMON_OVERRIDE_FIELDS,
    ...(category === STRUCTURE_CATEGORIES.BUILDING
      ? BUILDING_DEFINITION_FIELDS
      : PROP_DEFINITION_FIELDS),
  ])
}

function matchesTheme(definition: { generation: { themes: any } }, theme: string) {
  const { themes } = definition.generation
  return themes === null || themes.includes(theme)
}

/**
 * Build the config handed to `Building` or `Prop` from a definition and the
 * instance overrides. Every definition value stays shared and frozen: the
 * structure constructors clone what they own per instance, so two instances
 * built from the same definition never share a mutable object.
 */
function buildInstanceConfig(definition: { [x: string]: any; category: string; id: any; version: any; dimensions: any; footprint: any; assetId: any; metadata: any; colliders: any }, overrides: unknown, generateId: { (): string; (): any }) {
  assertPlainObject(overrides, 'Structure overrides')
  const allowed = allowedOverrideFields(definition.category)

  for (const key of Object.keys(overrides)) {
    if (LOCKED_OVERRIDE_FIELDS.includes(key)) {
      throw new TypeError(`Structure overrides cannot change "${key}"`)
    }
    if (!allowed.has(key)) {
      throw new TypeError(
        `Unknown override "${key}" for ${definition.category} definition "${definition.id}"`,
      )
    }
  }

  const categoryFields =
    definition.category === STRUCTURE_CATEGORIES.BUILDING
      ? BUILDING_DEFINITION_FIELDS
      : PROP_DEFINITION_FIELDS

  const config = {
    id: overrides.id === undefined ? generateId() : overrides.id,
    definitionId: definition.id,
    definitionVersion: definition.version,
    position: { x: 0, y: 0, z: 0 },
    dimensions: definition.dimensions,
    footprint: definition.footprint,
    assetId: definition.assetId,
    metadata: definition.metadata,
    colliders: definition.colliders,
  }
  for (const field of categoryFields) {
    config[field] = definition[field]
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) continue
    config[key] = value
  }
  return config
}

/**
 * Owner of the structure definitions of a run.
 *
 * A registry registers immutable definitions by id, refuses duplicates, lists
 * them by category or theme and instantiates the matching `Building` or `Prop`
 * from a definition id. Adding a new building or prop type means writing a
 * definition and registering it: no generator or class needs to change.
 *
 * The registry is owned explicitly by its caller (passed through
 * constructors). There is no global singleton and no module-level map: two
 * registries never share a definition.
 */
export class StructureRegistry {
  #definitions = new Map()
  #sequence = 0

  /** Number of registered definitions. */
  get size() {
    return this.#definitions.size
  }

  /** Frozen list of every registered definition, in registration order. */
  get definitions() {
    return Object.freeze([...this.#definitions.values()])
  }

  /**
   * Validate, freeze and register a definition.
   *
   * @param {object} definition Raw or already normalized definition data.
   * @returns {object} The frozen registered definition.
   * @throws {Error} When a definition with the same id is already registered.
   */
  register(definition: object): object {
    const normalized = createStructureDefinition(definition)
    if (this.#definitions.has(normalized.id)) {
      throw new Error(
        `Structure definition "${normalized.id}" is already registered`,
      )
    }
    this.#definitions.set(normalized.id, normalized)
    return normalized
  }

  /**
   * Look up a registered definition.
   *
   * @param {string} definitionId
   * @returns {object|null} The frozen definition, or null when unknown.
   */
  get(definitionId: string): object | null {
    if (typeof definitionId !== 'string') return null
    return this.#definitions.get(definitionId) ?? null
  }

  /** True when a definition with this id is registered. */
  has(definitionId: string | undefined) {
    return typeof definitionId === 'string'
      ? this.#definitions.has(definitionId)
      : false
  }

  /**
   * List registered definitions, in registration order.
   *
   * @param {object} [filters]
   * @param {'building'|'prop'} [filters.category] Keep one category only.
   * @param {string} [filters.theme] Keep the definitions a theme may pick
   *   (definitions without a theme restriction match every theme).
   * @returns {readonly object[]} Frozen list of frozen definitions.
   */
  list(filters: { category?: 'building' | 'prop'; theme?: string } = {}): readonly object[] {
    assertPlainObject(filters, 'Structure registry filters')
    for (const key of Object.keys(filters)) {
      if (!LIST_FILTER_FIELDS.includes(key)) {
        throw new TypeError(`Unknown structure registry filter "${key}"`)
      }
    }

    const { category = null, theme = null } = filters
    if (category !== null && !KNOWN_CATEGORIES.has(category)) {
      throw new TypeError(
        `Structure registry category filter must be one of ${[...KNOWN_CATEGORIES].join(', ')}`,
      )
    }
    if (theme !== null) assertNonEmptyString(theme, 'Structure registry theme')

    const matches = []
    for (const definition of this.#definitions.values()) {
      if (category !== null && definition.category !== category) continue
      if (theme !== null && !matchesTheme(definition, theme)) continue
      matches.push(definition)
    }
    return Object.freeze(matches)
  }

  /**
   * Verify the definition versions recorded by a save against this registry.
   * A save stores the version of every definition it was generated with; a
   * load refuses to continue as soon as one definition drifted or vanished.
   *
   * @param {object} versions Plain object `{ [definitionId]: version }`.
   * @returns {true} When every recorded definition still matches.
   * @throws {RangeError} When a saved definition is not registered anymore.
   * @throws {Error} When a definition changed since the save.
   */
  verifyVersions(versions: object): true {
    assertPlainObject(versions, 'Saved definition versions')
    for (const [definitionId, expectedVersion] of Object.entries(versions)) {
      const definition = this.#definitions.get(definitionId)
      if (definition === undefined) {
        throw new RangeError(
          `Saved structure definition "${definitionId}" is not registered`,
        )
      }
      verifyDefinitionVersion(definition, expectedVersion)
    }
    return true
  }

  /**
   * Snapshot of the definition versions of this registry, in registration
   * order, ready to be stored in a save.
   *
   * @returns {Readonly<Record<string, string>>} Frozen `{ id: version }` map.
   */
  versions(): Readonly<Record<string, string>> {
    const versions = {}
    for (const definition of this.#definitions.values()) {
      versions[definition.id] = definition.version
    }
    return Object.freeze(versions)
  }

  /**
   * Instantiate a registered definition. The category of the definition picks
   * the class: `Building` or `Prop`. `overrides` replaces instance-level
   * fields (`id`, `position`, `rotation`, dimensions, metadata, colliders and
   * the category-specific config); it can never change the definition id or
   * the category. Without an `id` override the registry generates a unique
   * instance id.
   *
   * @param {string} definitionId
   * @param {object} [overrides]
   * @returns {Building|Prop} A fresh structure instance.
   */
  create(definitionId: string, overrides: object = {}): Building | Prop {
    assertNonEmptyString(definitionId, 'Structure definition id')
    const definition = this.#definitions.get(definitionId)
    if (definition === undefined) {
      throw new RangeError(`Unknown structure definition "${definitionId}"`)
    }

    const config = buildInstanceConfig(definition, overrides, () => {
      this.#sequence += 1
      return `${definition.id}-${this.#sequence}`
    })
    return definition.category === STRUCTURE_CATEGORIES.BUILDING
      ? new Building(config)
      : new Prop(config)
  }
}
