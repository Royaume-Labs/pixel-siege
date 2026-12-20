import { THEMES } from '../data/themes.js'
import { SeededRandom, hashSeed } from '../core/rng.js'
import {
  createBuildingDecor,
  createBuildingModules,
  createWallColliders,
  rollOpenings,
} from './building-modules.js'
import {
  DEFAULT_SEED,
  DEFAULT_SPAWN,
  MAP_SIZE,
  MAX_SEED_LENGTH,
  OCCUPANCY,
  STRUCTURE_CATEGORIES,
  TILE_SIZE,
} from './world-constants.js'

/** Half width (in tiles) of the legacy cross-shaped road, centre excluded. */
const ROAD_HALF_WIDTH = 3

/** Half width (in tiles) of the legacy central plaza. */
const PLAZA_HALF_WIDTH = 4

/** Number of placement attempts after which the legacy loop gives up. */
const MAX_PLACEMENT_ATTEMPTS = 600

/** Legacy default building target: 9 buildings plus a 0..3 draw. */
const DEFAULT_BUILDING_COUNT = 9
const DEFAULT_BUILDING_COUNT_SPREAD = 3

/** Fields accepted inside a definition's `generation.placement` record. */
const PLACEMENT_FIELDS = Object.freeze([
  'tiles',
  'height',
  'inset',
  'clearance',
  'margin',
  'minRadius',
  'chestSpots',
  'openings',
])

const TILES_FIELDS = Object.freeze(['width', 'depth'])
const RANGE_FIELDS = Object.freeze(['min', 'max'])
const CHEST_SPOT_FIELDS = Object.freeze(['min', 'max', 'inset'])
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
const ROOF_FIELDS = Object.freeze(['expand', 'thickness'])
const EXPAND_FIELDS = Object.freeze(['width', 'depth'])

const GENERATE_OPTIONS = Object.freeze(['theme'])

/**
 * Key world locations emitted by the generator. The central plaza is kept
 * clear by the occupancy grid (its tiles are road tiles), so no structure can
 * ever cover it.
 */
export const WORLD_KEY_LOCATIONS = Object.freeze([
  Object.freeze({ id: 'plaza', x: DEFAULT_SPAWN.x, z: DEFAULT_SPAWN.z }),
])

function assertPlainObject(value, label) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${label} must be an object`)
  }
  return value
}

function assertKnownFields(value, allowed, label) {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) {
      throw new TypeError(`${label} has an unknown field "${key}"`)
    }
  }
}

function readBoundedNumber(
  value,
  label,
  { integer = false, minimum = 0, exclusiveMinimum = false } = {},
) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${label} must be a finite number`)
  }
  if (integer && !Number.isInteger(value)) {
    throw new TypeError(`${label} must be an integer`)
  }
  const tooSmall = exclusiveMinimum ? value <= minimum : value < minimum
  if (tooSmall) {
    throw new RangeError(
      `${label} must be ${exclusiveMinimum ? 'greater than' : 'at least'} ${minimum}`,
    )
  }
  return value
}

function readRange(value, label, options = {}) {
  assertPlainObject(value, label)
  assertKnownFields(value, RANGE_FIELDS, label)
  const min = readBoundedNumber(value.min, `${label} min`, options)
  const max = readBoundedNumber(value.max, `${label} max`, options)
  if (max < min) {
    throw new RangeError(`${label} max must be greater than or equal to min`)
  }
  return Object.freeze({ min, max })
}

function readTiles(raw, definition, margin) {
  const label = `Definition "${definition.id}" placement tiles`
  const fallbackWidth = Math.max(
    1,
    Math.round(definition.footprint.width / TILE_SIZE),
  )
  const fallbackDepth = Math.max(
    1,
    Math.round(definition.footprint.depth / TILE_SIZE),
  )

  if (raw === undefined || raw === null) {
    return Object.freeze({
      width: Object.freeze({ min: fallbackWidth, max: fallbackWidth }),
      depth: Object.freeze({ min: fallbackDepth, max: fallbackDepth }),
    })
  }
  assertPlainObject(raw, label)
  assertKnownFields(raw, TILES_FIELDS, label)

  const width =
    raw.width === undefined
      ? Object.freeze({ min: fallbackWidth, max: fallbackWidth })
      : readRange(raw.width, `${label} width`, { integer: true, minimum: 1 })
  const depth =
    raw.depth === undefined
      ? Object.freeze({ min: fallbackDepth, max: fallbackDepth })
      : readRange(raw.depth, `${label} depth`, { integer: true, minimum: 1 })

  const maxSpan = MAP_SIZE - margin * 2
  if (width.max > maxSpan || depth.max > maxSpan) {
    throw new RangeError(
      `${label} must fit inside the ${MAP_SIZE} × ${MAP_SIZE} grid with a ${margin}-tile margin`,
    )
  }
  return Object.freeze({ width, depth })
}

function readChestSpots(raw, label) {
  if (raw === undefined || raw === null) return null
  assertPlainObject(raw, label)
  assertKnownFields(raw, CHEST_SPOT_FIELDS, label)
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
  const inset =
    raw.inset === undefined
      ? 0
      : readBoundedNumber(raw.inset, `${label} inset`, { minimum: 0 })
  return Object.freeze({ min, max, inset })
}

function readWindowCount(raw, label) {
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

function readGaps(raw, label) {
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
  const range = (value, name, fallback, options = { minimum: 0 }) =>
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
 * the walls of an instance. `null` means solid walls with no opening.
 */
function readOpenings(raw, label) {
  if (raw === undefined || raw === null) return null
  assertPlainObject(raw, label)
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
  const optional = (value, name, options) =>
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
  if (sill !== null && head !== null && head <= sill) {
    throw new RangeError(
      `${label} head must be greater than sill (sill ${sill}, head ${head})`,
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

/**
 * Read and validate the placement constraints of a definition. Unknown fields
 * throw so a typo in a definition fails loudly instead of being ignored.
 */
function readPlacement(definition) {
  const raw = definition.generation.placement
  const label = `Definition "${definition.id}" placement`
  assertPlainObject(raw, label)
  assertKnownFields(raw, PLACEMENT_FIELDS, label)

  const margin =
    raw.margin === undefined
      ? 0
      : readBoundedNumber(raw.margin, `${label} margin`, {
          integer: true,
          minimum: 0,
        })
  const tiles = readTiles(raw.tiles, definition, margin)
  const height =
    raw.height === undefined
      ? Object.freeze({
          min: definition.dimensions.height,
          max: definition.dimensions.height,
        })
      : readRange(raw.height, `${label} height`, {
          minimum: 0,
          exclusiveMinimum: true,
        })
  const inset =
    raw.inset === undefined
      ? 0
      : readBoundedNumber(raw.inset, `${label} inset`, { minimum: 0 })
  const clearance =
    raw.clearance === undefined
      ? 0
      : readBoundedNumber(raw.clearance, `${label} clearance`, {
          integer: true,
          minimum: 0,
        })
  const minRadius =
    raw.minRadius === undefined
      ? 0
      : readBoundedNumber(raw.minRadius, `${label} minRadius`, { minimum: 0 })
  const chestSpots = readChestSpots(raw.chestSpots, `${label} chestSpots`)
  const openings = readOpenings(raw.openings, `${label} openings`)

  return Object.freeze({
    tiles,
    height,
    inset,
    clearance,
    margin,
    minRadius,
    chestSpots,
    openings,
  })
}

/**
 * Read the optional roof slab of a building definition: the legacy roof
 * collider (`kind: 'roof'`, `map: false`, solid) grown by `expand` over the
 * building body. A definition without roof (the ruin) returns null.
 */
function readRoof(definition) {
  const raw = definition.structural.roof
  if (raw === undefined || raw === null) return null
  const label = `Definition "${definition.id}" structural roof`
  assertPlainObject(raw, label)
  assertKnownFields(raw, ROOF_FIELDS, label)

  let expand = Object.freeze({ width: 0, depth: 0 })
  if (raw.expand !== undefined && raw.expand !== null) {
    assertPlainObject(raw.expand, `${label} expand`)
    assertKnownFields(raw.expand, EXPAND_FIELDS, `${label} expand`)
    expand = Object.freeze({
      width:
        raw.expand.width === undefined
          ? 0
          : readBoundedNumber(raw.expand.width, `${label} expand width`, {
              minimum: 0,
            }),
      depth:
        raw.expand.depth === undefined
          ? 0
          : readBoundedNumber(raw.expand.depth, `${label} expand depth`, {
              minimum: 0,
            }),
    })
  }
  const thickness = readBoundedNumber(raw.thickness, `${label} thickness`, {
    minimum: 0,
    exclusiveMinimum: true,
  })
  return Object.freeze({ expand, thickness })
}

/** Read the selection weight of a definition; weight 0 means never picked. */
function readWeight(definition) {
  const weight = definition.generation.weight
  readBoundedNumber(weight, `Definition "${definition.id}" weight`, {
    minimum: 0,
  })
  return weight
}

function normalizeSeed(seedInput) {
  const raw =
    seedInput === undefined || seedInput === null ? '' : String(seedInput)
  return raw.toUpperCase().slice(0, MAX_SEED_LENGTH) || DEFAULT_SEED
}

/**
 * Legacy theme selection: `themeFor(seed) = THEMES[seed % THEMES.length]`.
 *
 * @param {number} seed Unsigned 32-bit numeric seed.
 * @returns {object} Frozen theme from `data/themes.js`.
 */
export function themeForSeed(seed) {
  return THEMES[seed % THEMES.length]
}

function resolveTheme(seed, requestedTheme) {
  if (requestedTheme === undefined || requestedTheme === null) {
    return themeForSeed(seed)
  }
  if (typeof requestedTheme !== 'string' || requestedTheme.length === 0) {
    throw new TypeError('World generator theme must be a non-empty theme id')
  }
  const theme = THEMES.find((entry) => entry.id === requestedTheme)
  if (theme === undefined) {
    throw new RangeError(
      `Unknown world theme "${requestedTheme}"; expected one of ${THEMES.map((entry) => entry.id).join(', ')}`,
    )
  }
  return theme
}

const cellIndex = (i, j) => j * MAP_SIZE + i

/** Legacy occupancy grid: the cross road and the central plaza are blocked. */
function createOccupancyGrid() {
  const occupancy = new Int8Array(MAP_SIZE * MAP_SIZE)
  const centre = MAP_SIZE / 2
  for (let j = 0; j < MAP_SIZE; j++) {
    for (let i = 0; i < MAP_SIZE; i++) {
      if (
        Math.abs(i - centre) <= ROAD_HALF_WIDTH ||
        Math.abs(j - centre) <= ROAD_HALF_WIDTH
      ) {
        occupancy[cellIndex(i, j)] = OCCUPANCY.ROAD
      }
      if (
        Math.abs(i - centre) <= PLAZA_HALF_WIDTH &&
        Math.abs(j - centre) <= PLAZA_HALF_WIDTH
      ) {
        occupancy[cellIndex(i, j)] = OCCUPANCY.ROAD
      }
    }
  }
  return occupancy
}

/**
 * Legacy `areaFree`: the footprint must stay inside the grid margin and every
 * tile of its `clearance` halo must still be free.
 */
function isAreaFree(
  occupancy,
  i0,
  j0,
  widthTiles,
  depthTiles,
  clearance,
  margin,
) {
  if (i0 < margin || j0 < margin) return false
  if (i0 + widthTiles > MAP_SIZE - margin) return false
  if (j0 + depthTiles > MAP_SIZE - margin) return false

  const startI = i0 - clearance
  const startJ = j0 - clearance
  const endI = i0 + widthTiles - 1 + clearance
  const endJ = j0 + depthTiles - 1 + clearance
  if (startI < 0 || startJ < 0) return false
  if (endI >= MAP_SIZE || endJ >= MAP_SIZE) return false

  for (let j = startJ; j <= endJ; j++) {
    for (let i = startI; i <= endI; i++) {
      if (occupancy[cellIndex(i, j)] !== OCCUPANCY.FREE) return false
    }
  }
  return true
}

function markArea(occupancy, i0, j0, widthTiles, depthTiles) {
  for (let j = j0; j < j0 + depthTiles; j++) {
    for (let i = i0; i < i0 + widthTiles; i++) {
      occupancy[cellIndex(i, j)] = OCCUPANCY.STRUCTURE
    }
  }
}

/** Draw an integer range; a fixed range consumes no random draw. */
function drawInt(rng, min, max) {
  return min === max ? min : rng.int(min, max)
}

/** Draw a float range; a fixed range consumes no random draw. */
function drawRange(rng, min, max) {
  return min === max ? min : rng.range(min, max)
}

/**
 * Weighted definition pick: one `rng.next()` draw against the cumulative
 * weights, in registry order. Returns null when no definition has a weight.
 */
function pickDefinition(entries, rng) {
  let total = 0
  for (const entry of entries) total += entry.weight
  if (total <= 0) return null

  const roll = rng.next() * total
  let cumulative = 0
  for (const entry of entries) {
    cumulative += entry.weight
    if (roll < cumulative) return entry
  }
  return entries[entries.length - 1]
}

function createRoofCollider(definition, roof, bounds) {
  const { id, x, z, width, height, depth } = bounds
  const growX = roof.expand.width / 2
  const growZ = roof.expand.depth / 2
  return {
    kind: 'roof',
    map: false,
    structureId: id,
    minx: x - width / 2 - growX,
    maxx: x + width / 2 + growX,
    miny: height,
    maxy: height + roof.thickness,
    minz: z - depth / 2 - growZ,
    maxz: z + depth / 2 + growZ,
    alive: true,
    solid: true,
    destructible: false,
    explosive: false,
    hp: 0,
    maxhp: 0,
    score: 0,
  }
}

/**
 * Colliders of a building instance: the wall segments cut around the rolled
 * openings plus the optional solid roof slab from `structural.roof`.
 */
function createBuildingColliders(definition, roof, bounds, openings) {
  const colliders = createWallColliders(definition, bounds, openings)
  if (roof !== null)
    colliders.push(createRoofCollider(definition, roof, bounds))
  return colliders
}

function createChestSpots(definition, chestSpots, rng, bounds) {
  if (chestSpots === null || chestSpots.max === 0) return []
  const count = drawInt(rng, chestSpots.min, chestSpots.max)
  if (count === 0) return []

  const spanX = bounds.width / 2 - chestSpots.inset
  const spanZ = bounds.depth / 2 - chestSpots.inset
  if (spanX <= 0 || spanZ <= 0) {
    throw new RangeError(
      `Definition "${definition.id}" chestSpots inset leaves no room inside the building body`,
    )
  }

  const spots = []
  for (let index = 0; index < count; index++) {
    spots.push({
      x: bounds.x + rng.range(-spanX, spanX),
      z: bounds.z + rng.range(-spanZ, spanZ),
      inside: true,
    })
  }
  return spots
}

function readCount(value, label) {
  return readBoundedNumber(value, label, { integer: true, minimum: 0 })
}

/**
 * Instance id of a generated structure: definition, seed, theme and tile
 * position of its footprint origin. The placement counter, the weights and the
 * registry content are deliberately left out, so adding a definition or
 * rebalancing weights can never slide an id onto another structure, and a
 * forced theme never shares an id with the seed's default theme.
 *
 * Two buildings can never share the same footprint origin (occupancy marks the
 * whole footprint and its clearance), so the id stays unique per world.
 *
 * @param {string} definitionId
 * @param {string} seedHex
 * @param {string} themeId
 * @param {number} i0
 * @param {number} j0
 * @returns {string}
 */
function createInstanceId(definitionId, seedHex, themeId, i0, j0) {
  return `${definitionId}-${seedHex}-${themeId}-${i0}-${j0}`
}

/**
 * Pure, deterministic producer of generated worlds.
 *
 * The generator is driven by the `StructureRegistry` it receives: it lists the
 * building definitions eligible for the theme, picks one by weight, rolls its
 * placement and size from the definition data and instantiates it through the
 * registry. It knows no type by name and can never place a definition that is
 * not registered.
 *
 * All randomness goes through one `SeededRandom` created from the normalized
 * seed. Same seed + same theme + same registry = same world, instance ids and
 * colliders included. Instance ids are derived from the definition, the seed,
 * the theme and the footprint origin tile (`createInstanceId`), never from a
 * placement counter, so registry changes cannot slide an id onto another
 * structure and a forced theme never reuses another theme's ids.
 * The draw order is:
 * 1. building target (`rng.int(0, buildingCountSpread)`),
 * 2. per attempt: weighted definition pick (one `rng.next()`), tile width,
 *    tile depth, `i0`, `j0`, then — only when the footprint fits — the height
 *    roll, then the chest spot count and positions.
 */
export class WorldGenerator {
  #registry
  #buildingCount
  #buildingCountSpread

  /**
   * @param {object} options
   * @param {import('./structures/structure-registry.js').StructureRegistry} options.registry
   *   Registry the generator reads definitions from and creates instances in.
   * @param {number} [options.buildingCount] Base number of buildings placed
   *   (legacy: 9).
   * @param {number} [options.buildingCountSpread] Extra buildings rolled with
   *   `rng.int(0, spread)` (legacy: 3).
   */
  constructor({
    registry,
    buildingCount = DEFAULT_BUILDING_COUNT,
    buildingCountSpread = DEFAULT_BUILDING_COUNT_SPREAD,
  } = {}) {
    if (
      registry === null ||
      typeof registry !== 'object' ||
      typeof registry.list !== 'function' ||
      typeof registry.create !== 'function'
    ) {
      throw new TypeError(
        'WorldGenerator requires a structure registry exposing list() and create()',
      )
    }
    this.#registry = registry
    this.#buildingCount = readCount(
      buildingCount,
      'World generator buildingCount',
    )
    this.#buildingCountSpread = readCount(
      buildingCountSpread,
      'World generator buildingCountSpread',
    )
  }

  /**
   * Registry the generator reads definitions from and creates instances in.
   * Exposed read-only so a caller (e.g. world save restore) can check it is
   * still the registry a world is regenerated with.
   */
  get registry() {
    return this.#registry
  }

  /**
   * Generate a world from a seed and an optional theme.
   *
   * @param {unknown} seedInput Raw seed submitted by the player.
   * @param {object} [options]
   * @param {string} [options.theme] Theme id to force; defaults to the legacy
   *   `themeFor(seed)` selection.
   * @returns {object} `WorldGeneration` result validated by `World.regenerate()`.
   */
  generate(seedInput, options = {}) {
    assertPlainObject(options, 'World generator options')
    assertKnownFields(options, GENERATE_OPTIONS, 'World generator options')

    const seedStr = normalizeSeed(seedInput)
    const seed = hashSeed(seedStr)
    const rng = new SeededRandom(seed)
    const theme = resolveTheme(seed, options.theme)

    const entries = this.#registry
      .list({ category: STRUCTURE_CATEGORIES.BUILDING, theme: theme.id })
      .map((definition) => ({
        definition,
        weight: readWeight(definition),
        placement: readPlacement(definition),
        roof: readRoof(definition),
      }))
      .filter((entry) => entry.weight > 0)

    const occupancy = createOccupancyGrid()
    const structures = []
    const colliders = []
    const chestSpots = []
    const seedHex = seed.toString(16).padStart(8, '0')

    const want =
      this.#buildingCountSpread === 0
        ? this.#buildingCount
        : this.#buildingCount + rng.int(0, this.#buildingCountSpread)

    let placed = 0
    let attempts = 0
    while (placed < want && attempts < MAX_PLACEMENT_ATTEMPTS) {
      attempts += 1
      const entry = pickDefinition(entries, rng)
      if (entry === null) break

      const { definition, placement, roof } = entry
      const widthTiles = drawInt(
        rng,
        placement.tiles.width.min,
        placement.tiles.width.max,
      )
      const depthTiles = drawInt(
        rng,
        placement.tiles.depth.min,
        placement.tiles.depth.max,
      )
      const i0 = rng.int(
        placement.margin,
        MAP_SIZE - placement.margin - widthTiles,
      )
      const j0 = rng.int(
        placement.margin,
        MAP_SIZE - placement.margin - depthTiles,
      )

      if (
        !isAreaFree(
          occupancy,
          i0,
          j0,
          widthTiles,
          depthTiles,
          placement.clearance,
          placement.margin,
        )
      ) {
        continue
      }

      const x = (i0 + widthTiles / 2 - MAP_SIZE / 2) * TILE_SIZE
      const z = (j0 + depthTiles / 2 - MAP_SIZE / 2) * TILE_SIZE
      if (placement.minRadius > 0 && Math.hypot(x, z) < placement.minRadius) {
        continue
      }

      const height = drawRange(rng, placement.height.min, placement.height.max)
      const width = widthTiles * TILE_SIZE - placement.inset
      const depth = depthTiles * TILE_SIZE - placement.inset
      if (width <= 0 || depth <= 0) {
        throw new RangeError(
          `Definition "${definition.id}" placement inset leaves no room inside a ${widthTiles} × ${depthTiles} tile footprint`,
        )
      }

      markArea(occupancy, i0, j0, widthTiles, depthTiles)

      const id = createInstanceId(definition.id, seedHex, theme.id, i0, j0)
      const bounds = { id, x, z, width, height, depth }
      const openings =
        placement.openings === null
          ? []
          : rollOpenings(placement.openings, rng, { width, depth })
      const decor = createBuildingDecor(definition, rng, bounds)
      const structureColliders = createBuildingColliders(
        definition,
        roof,
        bounds,
        openings,
        decor,
      )
      const modules = [
        ...createBuildingModules(definition, bounds, openings, roof),
        ...decor.modules,
      ]
      const spots = createChestSpots(
        definition,
        placement.chestSpots,
        rng,
        bounds,
      )

      const structure = this.#registry.create(definition.id, {
        id,
        position: { x, y: 0, z },
        dimensions: { width, height, depth },
        footprint: {
          width: widthTiles * TILE_SIZE,
          depth: depthTiles * TILE_SIZE,
        },
        colliders: structureColliders,
        openings,
        modules,
      })

      structures.push(structure)
      chestSpots.push(...spots)
      for (const collider of structure.colliders) colliders.push(collider)
      placed += 1
    }

    return {
      seedStr,
      seed,
      theme,
      structures,
      colliders,
      spawn: { x: DEFAULT_SPAWN.x, z: DEFAULT_SPAWN.z },
      chestSpots,
      keyLocations: WORLD_KEY_LOCATIONS.map((location) => ({ ...location })),
      occupancy,
    }
  }
}
