/**
 * Logical collider of the generated world: an axis-aligned bounding box with
 * the legacy field names and conventions (`minx` / `maxx` / `miny` / `maxy` /
 * `minz` / `maxz`, `kind`, `map`, `structureId`, `alive`, `solid`,
 * `destructible`, `explosive`, `hp`, `maxhp`, `score`).
 *
 * A collider is purely logical: no mesh, no material, no scene reference, no
 * Three.js object. Collision queries read the bounds directly, so any object
 * exposing the legacy AABB fields is accepted as a collider by the query
 * functions; `Collider` is the class the world and its structures create.
 */

const DEFAULTS = Object.freeze({
  kind: 'wall',
  map: true,
  structureId: null,
  alive: true,
  solid: true,
  destructible: false,
  explosive: false,
  hp: 0,
  maxhp: 0,
  score: 0,
})

function assertFiniteNumber(value: unknown, label: string) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${label} must be a finite number`)
  }
  return value
}

function assertNonNegativeNumber(value: number, label: string) {
  assertFiniteNumber(value, label)
  if (value < 0) {
    throw new RangeError(`${label} must be greater than or equal to 0`)
  }
  return value
}

function assertBoolean(value: boolean, label: string) {
  if (typeof value !== 'boolean') {
    throw new TypeError(`${label} must be a boolean`)
  }
  return value
}

function readKind(value: string | any[], label: string) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError(`${label} must be a non-empty string`)
  }
  return value
}

function readStructureId(value: string | any[] | null, label: string) {
  if (value === null) return null
  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError(`${label} must be a non-empty string or null`)
  }
  return value
}

/** Read the six AABB bounds of a collider descriptor and check they form a box. */
function readBounds(config: { minx: any; maxx: any; miny: any; maxy: any; minz: any; maxz: any; kind?: string | undefined; map?: boolean | undefined; structureId?: string | null | undefined; alive?: boolean | undefined; solid?: boolean | undefined; destructible?: boolean | undefined; explosive?: boolean | undefined; hp?: number | undefined; maxhp?: number | undefined; score?: number | undefined }, label: string) {
  const minx = assertFiniteNumber(config.minx, `${label} minx`)
  const maxx = assertFiniteNumber(config.maxx, `${label} maxx`)
  const miny = assertFiniteNumber(config.miny, `${label} miny`)
  const maxy = assertFiniteNumber(config.maxy, `${label} maxy`)
  const minz = assertFiniteNumber(config.minz, `${label} minz`)
  const maxz = assertFiniteNumber(config.maxz, `${label} maxz`)
  if (maxx < minx) {
    throw new RangeError(`${label} maxx must be greater than or equal to minx`)
  }
  if (maxy < miny) {
    throw new RangeError(`${label} maxy must be greater than or equal to miny`)
  }
  if (maxz < minz) {
    throw new RangeError(`${label} maxz must be greater than or equal to minz`)
  }
  return { minx, maxx, miny, maxy, minz, maxz }
}

function readPositiveSize(value: number, label: string) {
  assertFiniteNumber(value, label)
  if (value <= 0) {
    throw new RangeError(`${label} must be greater than 0`)
  }
  return value
}

/**
 * A logical AABB collider of the world.
 *
 * The legacy fields are plain writable own properties so existing readers and
 * structural comparisons keep working; lifecycle changes also go through the
 * explicit `setAlive`, `setSolid`, `deactivate` and `setStructureId` methods.
 */
export class Collider {
  declare kind: string
  declare maxz: number
  declare minz: number
  declare maxy: number
  declare miny: number
  declare maxx: number
  declare minx: number
  declare alive: boolean
  declare structureId: string
  declare hp: number
  declare score: any
  declare maxhp: any
  declare explosive: any
  declare destructible: any
  declare solid: any
  declare map: any
  /**
   * @param {object} config Legacy collider fields.
   * @param {number} config.minx
   * @param {number} config.maxx
   * @param {number} config.miny
   * @param {number} config.maxy
   * @param {number} config.minz
   * @param {number} config.maxz
   * @param {string} [config.kind] Collider kind (legacy `kind`, default `wall`).
   * @param {boolean} [config.map] Part of the minimap (`map`, default true).
   * @param {string|null} [config.structureId] Owning structure instance id, or
   *   null for a world-owned collider such as a border.
   * @param {boolean} [config.alive] Whether the collider takes part in queries.
   * @param {boolean} [config.solid] Whether the collider blocks movement.
   * @param {boolean} [config.destructible] Whether the collider can be destroyed.
   * @param {boolean} [config.explosive] Whether the collider belongs to an
   *   explosive object.
   * @param {number} [config.hp] Remaining hit points (`0` when not destructible).
   * @param {number} [config.maxhp] Maximum hit points.
   * @param {number} [config.score] Score granted when destroyed.
   */
  constructor(config: { minx: number; maxx: number; miny: number; maxy: number; minz: number; maxz: number; kind?: string; map?: boolean; structureId?: string | null; alive?: boolean; solid?: boolean; destructible?: boolean; explosive?: boolean; hp?: number; maxhp?: number; score?: number }) {
    if (
      config === null ||
      typeof config !== 'object' ||
      Array.isArray(config)
    ) {
      throw new TypeError('Collider config must be an object')
    }
    const label = 'Collider'
    const bounds = readBounds(config, label)

    this.kind =
      config.kind === undefined
        ? DEFAULTS.kind
        : readKind(config.kind, `${label} kind`)
    this.map =
      config.map === undefined
        ? DEFAULTS.map
        : assertBoolean(config.map, `${label} map`)
    this.structureId =
      config.structureId === undefined
        ? DEFAULTS.structureId
        : readStructureId(config.structureId, `${label} structureId`)
    this.minx = bounds.minx
    this.maxx = bounds.maxx
    this.miny = bounds.miny
    this.maxy = bounds.maxy
    this.minz = bounds.minz
    this.maxz = bounds.maxz
    this.alive =
      config.alive === undefined
        ? DEFAULTS.alive
        : assertBoolean(config.alive, `${label} alive`)
    this.solid =
      config.solid === undefined
        ? DEFAULTS.solid
        : assertBoolean(config.solid, `${label} solid`)
    this.destructible =
      config.destructible === undefined
        ? DEFAULTS.destructible
        : assertBoolean(config.destructible, `${label} destructible`)
    this.explosive =
      config.explosive === undefined
        ? DEFAULTS.explosive
        : assertBoolean(config.explosive, `${label} explosive`)
    this.hp =
      config.hp === undefined
        ? DEFAULTS.hp
        : assertNonNegativeNumber(config.hp, `${label} hp`)
    this.maxhp =
      config.maxhp === undefined
        ? DEFAULTS.maxhp
        : assertNonNegativeNumber(config.maxhp, `${label} maxhp`)
    this.score =
      config.score === undefined
        ? DEFAULTS.score
        : assertNonNegativeNumber(config.score, `${label} score`)
  }

  /**
   * Build a collider from the legacy `worldBox` geometry: a box standing on
   * `y`, centred on `x` / `z`, the bounds derived from its size.
   *
   * @param {object} box Box descriptor: `{ x, y, z, width, height, depth }`
   *   plus the optional legacy collider fields.
   * @returns {Collider}
   */
  static fromBox(box: object): Collider {
    if (box === null || typeof box !== 'object' || Array.isArray(box)) {
      throw new TypeError('Collider box must be an object')
    }
    const x = assertFiniteNumber(box.x, 'Collider box x')
    const y =
      box.y === undefined ? 0 : assertFiniteNumber(box.y, 'Collider box y')
    const z = assertFiniteNumber(box.z, 'Collider box z')
    const width = readPositiveSize(box.width, 'Collider box width')
    const height = readPositiveSize(box.height, 'Collider box height')
    const depth = readPositiveSize(box.depth, 'Collider box depth')
    return new Collider({
      ...box,
      minx: x - width / 2,
      maxx: x + width / 2,
      miny: y,
      maxy: y + height,
      minz: z - depth / 2,
      maxz: z + depth / 2,
    })
  }

  /** Width of the box on X. */
  get width() {
    return this.maxx - this.minx
  }

  /** Height of the box on Y. */
  get height() {
    return this.maxy - this.miny
  }

  /** Depth of the box on Z. */
  get depth() {
    return this.maxz - this.minz
  }

  /** Legacy field snapshot of the collider. */
  toDescriptor() {
    return {
      kind: this.kind,
      map: this.map,
      structureId: this.structureId,
      minx: this.minx,
      maxx: this.maxx,
      miny: this.miny,
      maxy: this.maxy,
      minz: this.minz,
      maxz: this.maxz,
      alive: this.alive,
      solid: this.solid,
      destructible: this.destructible,
      explosive: this.explosive,
      hp: this.hp,
      maxhp: this.maxhp,
      score: this.score,
    }
  }

  /** Fresh independent collider with the same fields and state. */
  clone() {
    return new Collider(this.toDescriptor())
  }

  /** Mark the collider alive or dead. Returns this collider, for chaining. */
  setAlive(alive: number | boolean) {
    this.alive = assertBoolean(alive, 'Collider alive')
    return this
  }

  /** Mark the collider solid or not. Returns this collider, for chaining. */
  setSolid(solid: string | boolean) {
    this.solid = assertBoolean(solid, 'Collider solid')
    return this
  }

  /**
   * Deactivate the collider: it stops taking part in collision queries and no
   * longer blocks movement. Used when its structure is destroyed or removed.
   */
  deactivate() {
    this.alive = false
    this.solid = false
    return this
  }

  /** Attach the collider to a structure instance. Returns this, for chaining. */
  setStructureId(structureId: string | null) {
    this.structureId = readStructureId(structureId, 'Collider structureId')
    return this
  }
}
