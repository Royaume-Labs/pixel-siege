import { STRUCTURE_CATEGORIES } from '../world-constants.ts'
import {
  Structure,
  type StructureConfig,
  type StructureState,
} from './structure.ts'
import {
  assertKnownFields,
  assertNonEmptyString,
  assertNonNegativeNumber,
  assertPlainObject,
  assertPositiveNumber,
  readRecord,
} from './structure-config.ts'

const COLLISION_FIELDS = Object.freeze(['solid', 'kind', 'map'])
const DEFAULT_COLLISION = Object.freeze({
  solid: true,
  kind: 'prop',
  map: true,
})
const DEFAULT_DESTRUCTIBILITY = Object.freeze({
  destructible: false,
  maxHp: 0,
  score: 0,
})

export interface PropCollision {
  solid: boolean
  kind: string
  map: boolean
}

export interface PropDestructibility {
  destructible: boolean
  maxHp: number
  score: number
}

export interface PropExplosion {
  radius: number
  enemyDamage: number
  playerDamage: number
  structureDamage: number
}

/** Prop fields as declared in a config or definition. */
export interface PropFieldsInput {
  collision?: Partial<PropCollision> | null
  interaction?: Readonly<Record<string, unknown>> | null
  destructibility?: Partial<PropDestructibility> | null
  explosive?: boolean | null
  explosion?: (Partial<PropExplosion> & { radius: number }) | null
  environmentKind?: string | null
}

/** Normalized prop fields. */
export interface PropFields {
  collision: Readonly<PropCollision>
  interaction: Readonly<Record<string, unknown>>
  destructibility: Readonly<PropDestructibility>
  explosive: boolean
  explosion: Readonly<PropExplosion> | null
  environmentKind: string | null
}

export type PropConfig = StructureConfig & PropFieldsInput

function readCollision(value: PropFieldsInput['collision'], label: string) {
  if (value === undefined || value === null) return DEFAULT_COLLISION
  assertPlainObject(value, label)
  assertKnownFields(value, COLLISION_FIELDS, label)
  const solid = value.solid === undefined ? true : value.solid
  if (typeof solid !== 'boolean') {
    throw new TypeError(`${label} solid must be a boolean`)
  }
  const kind =
    value.kind === undefined
      ? DEFAULT_COLLISION.kind
      : assertNonEmptyString(value.kind, `${label} kind`)
  const map = value.map === undefined ? true : value.map
  if (typeof map !== 'boolean') {
    throw new TypeError(`${label} map must be a boolean`)
  }
  return Object.freeze({ solid, kind, map })
}

function readDestructibility(
  value: PropFieldsInput['destructibility'],
  label: string,
) {
  if (value === undefined || value === null) return DEFAULT_DESTRUCTIBILITY
  assertPlainObject(value, label)
  const destructible =
    value.destructible === undefined ? false : value.destructible
  if (typeof destructible !== 'boolean') {
    throw new TypeError(`${label} destructible must be a boolean`)
  }
  const maxHp =
    value.maxHp === undefined
      ? 0
      : assertNonNegativeNumber(value.maxHp, `${label} maxHp`)
  const score =
    value.score === undefined
      ? 0
      : assertNonNegativeNumber(value.score, `${label} score`)
  if (destructible && maxHp <= 0) {
    throw new TypeError(
      `${label} destructible props must define a positive maxHp`,
    )
  }
  return Object.freeze({ destructible, maxHp, score })
}

function readExplosive(value: boolean | null | undefined, label: string) {
  if (value === undefined || value === null) return false
  if (typeof value !== 'boolean') {
    throw new TypeError(`${label} must be a boolean`)
  }
  return value
}

function readExplosion(
  value: PropFieldsInput['explosion'],
  label: string,
  explosive: boolean,
) {
  if (value === undefined || value === null) return null
  assertPlainObject(value, label)
  if (!explosive) {
    throw new TypeError(
      `${label} cannot be defined when the prop is not explosive`,
    )
  }
  const readDamage = (
    entry: Partial<PropExplosion>,
    key: 'enemyDamage' | 'playerDamage' | 'structureDamage',
  ) =>
    entry[key] === undefined
      ? 0
      : assertNonNegativeNumber(entry[key], `${label} ${key}`)
  return Object.freeze({
    radius: assertPositiveNumber(value.radius, `${label} radius`),
    enemyDamage: readDamage(value, 'enemyDamage'),
    playerDamage: readDamage(value, 'playerDamage'),
    structureDamage: readDamage(value, 'structureDamage'),
  })
}

function readEnvironmentKind(value: string | null | undefined, label: string) {
  if (value === undefined || value === null) return null
  return assertNonEmptyString(value, label)
}

/**
 * Read and validate the prop-specific fields of a config or definition.
 * Shared by the `Prop` constructor and the definition normalization so both
 * accept exactly the same prop data.
 *
 * @returns Frozen normalized prop fields.
 */
export function readPropFields(
  config: PropFieldsInput,
  label: string,
): Readonly<PropFields> {
  const explosive = readExplosive(config.explosive, `${label} explosive`)
  return Object.freeze({
    collision: readCollision(config.collision, `${label} collision`),
    interaction: readRecord(config.interaction, `${label} interaction`),
    destructibility: readDestructibility(
      config.destructibility,
      `${label} destructibility`,
    ),
    explosive,
    explosion: readExplosion(config.explosion, `${label} explosion`, explosive),
    environmentKind: readEnvironmentKind(
      config.environmentKind,
      `${label} environmentKind`,
    ),
  })
}

/**
 * A prop placed in the world: a `Structure` that also exposes its collision
 * properties, interaction metadata, destructibility metadata, explosive
 * metadata and its optional environment category.
 *
 * A barrel, a crate, a rock or a fence is a `Prop` instance built from its own
 * config or definition; integrity is runtime state owned by the instance.
 */
export class Prop extends Structure {
  static category = STRUCTURE_CATEGORIES.PROP

  #collision: PropFields['collision']
  #interaction: PropFields['interaction']
  #destructibility: PropFields['destructibility']
  #explosive: boolean
  #explosion: PropFields['explosion']
  #environmentKind: string | null
  #hp: number
  /** Set by the scenario generator on the props it adapts to their site. */
  declare adaptation: unknown

  /**
   * @param config Common structure config plus the prop fields.
   * @param config.collision
   *   Collision properties: `solid` defaults to true, `kind` (the legacy
   *   collider kind, e.g. `barrel`, `crate`, `prop`, `weak`) defaults to
   *   `prop`, `map` (the legacy minimap flag: whether the collider is drawn on
   *   the minimap) defaults to true.
   * @param config.interaction Read-only interaction metadata.
   * @param config.destructibility
   *   Destructibility metadata; a destructible prop requires a positive `maxHp`.
   * @param config.explosive Whether the prop is an explosive object.
   * @param config.explosion
   *   Explosive metadata, only allowed on an explosive prop.
   * @param config.environmentKind Environment category the prop
   *   is tracked under (e.g. `barrel`, `crate`, `lamp`).
   */
  constructor(config: PropConfig) {
    super(config)
    const fields = readPropFields(config, `Prop "${this.id}"`)

    this.#collision = fields.collision
    this.#interaction = fields.interaction
    this.#destructibility = fields.destructibility
    this.#explosive = fields.explosive
    this.#explosion = fields.explosion
    this.#environmentKind = fields.environmentKind
    this.#hp = this.#destructibility.maxHp
  }

  /** Read-only collision properties of the prop. */
  get collision() {
    return this.#collision
  }

  /** Read-only interaction metadata of the prop. */
  get interaction() {
    return this.#interaction
  }

  /** Read-only destructibility metadata of the prop. */
  get destructibility() {
    return this.#destructibility
  }

  /** True when the prop is an explosive object. */
  get explosive() {
    return this.#explosive
  }

  /** Read-only explosive metadata of the prop, or null. */
  get explosion() {
    return this.#explosion
  }

  /** Environment category the prop is tracked under, or null. */
  get environmentKind() {
    return this.#environmentKind
  }

  /** Remaining integrity of the prop instance; 0 for indestructible props. */
  get hp() {
    return this.#hp
  }

  /** Maximum integrity of the prop instance; 0 for indestructible props. */
  get maxHp() {
    return this.#destructibility.maxHp
  }

  /** Prop runtime state: the shared structure state plus remaining integrity. */
  get state(): Readonly<StructureState & { hp: number }> {
    return Object.freeze({ ...super.state, hp: this.#hp })
  }

  /**
   * Consume integrity when the prop is destructible. Indestructible props
   * ignore damage, like the legacy colliders.
   *
   * @protected
   * @param amount Already validated damage amount.
   * @returns True when the integrity reached zero.
   */
  consumeDamage(amount: number): boolean {
    if (!this.#destructibility.destructible) return false
    this.#hp = Math.max(0, this.#hp - amount)
    return this.#hp === 0
  }
}
