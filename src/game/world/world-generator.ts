import { THEMES, type ThemeDefinition } from '../data/themes.ts'
import { SeededRandom, hashSeed } from '../core/rng.ts'
import {
  createBuildingDecor,
  createBuildingModules,
  createWallColliders,
  rollOpenings,
  roofBands,
  ROOF_KINDS,
  type BuildingBounds,
  type BuildingDecor,
  type GenerationRng,
  type PendingProp,
  type Roof,
} from './building-modules.ts'
import { Collider, type ColliderData } from './collision/collider.ts'
import { readOpeningSpec } from './opening-spec.ts'
import { PropPlacer, readPropSteps } from './prop-placement.ts'
import { createEnemySpawnCandidates } from './spawn-manager.ts'
import {
  assertKnownFields,
  assertPlainObject,
  readBoundedNumber,
} from './structures/structure-config.ts'
import {
  DEFAULT_SEED,
  DEFAULT_SPAWN,
  MAP_SIZE,
  MAX_SEED_LENGTH,
  OCCUPANCY,
  STRUCTURE_CATEGORIES,
  TILE_SIZE,
  WORLD_BORDER,
  WORLD_HALF_EXTENT,
} from './world-constants.ts'
import type { StructureRegistry } from './structures/structure-registry.ts'
import type {
  PlacementInput,
  Range,
  StructureDefinition,
} from './structures/structure-definition.ts'
import type { Building, Opening } from './structures/building.ts'
import type { Prop } from './structures/prop.ts'
import type { ChestSpot, KeyLocation, Point } from './scenario/types.ts'
import type { GenerateOptions, WorldGeneration } from './world.ts'

/** Half width (in tiles) of the legacy cross-shaped road, centre excluded. */
const ROAD_HALF_WIDTH = 3

/** Half width (in tiles) of the legacy central plaza. */
const PLAZA_HALF_WIDTH = 4

/** Number of placement attempts after which the legacy loop gives up. */
const MAX_PLACEMENT_ATTEMPTS = 600

/** Legacy default building target: 9 buildings plus a 0..3 draw. */
const DEFAULT_BUILDING_COUNT = 9
const DEFAULT_BUILDING_COUNT_SPREAD = 3

/**
 * Version of the generation algorithm itself. The seed, the theme, the draw
 * pool and the generator settings decide what a world looks like only as long
 * as the algorithm stays the same: a change to the draw order, the placement
 * loop, the occupancy rules or the id derivation changes worlds for existing
 * seeds. Bump this constant on every such change so a world save written by an
 * older algorithm is refused instead of being silently rebuilt into another
 * world.
 */
export const WORLD_GENERATOR_VERSION = 4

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
const CHEST_SPOT_FIELDS = Object.freeze(['min', 'max', 'inset', 'centerGap'])
const ROOF_FIELDS = Object.freeze(['expand', 'thickness', 'beforeDecor'])
const BAND_ROOF_FIELDS = Object.freeze([
  'expand',
  'thickness',
  'bands',
  'beforeDecor',
])
const BAND_FIELDS = Object.freeze(['strip', 'middle', 'overhang'])
const EXPAND_FIELDS = Object.freeze(['width', 'depth'])

const GENERATE_OPTIONS = Object.freeze(['theme'])

type ChestSpotRule = Readonly<{
  min: number
  max: number
  inset: number
  centerGap: number
}>

/** A `WorldGeneration` with everything `WorldGenerator` fills. */
export interface GeneratedWorld extends WorldGeneration {
  structures: (Building | Prop)[]
  colliders: Collider[]
  spawn: Point
  enemySpawnCandidates: Point[]
  chestSpots: ChestSpot[]
  keyLocations: readonly KeyLocation[]
  environment: Record<string, Prop[]>
  occupancy: Int8Array
}

/**
 * Key world locations emitted by the generator. The central plaza is kept
 * clear by the occupancy grid (its tiles are road tiles), so no structure can
 * ever cover it.
 */
export const WORLD_KEY_LOCATIONS = Object.freeze([
  Object.freeze({ id: 'plaza', x: DEFAULT_SPAWN.x, z: DEFAULT_SPAWN.z }),
])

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

function readTiles(
  raw: PlacementInput['tiles'],
  definition: Pick<StructureDefinition, 'id' | 'footprint'>,
  margin: number,
) {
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

function readChestSpots(
  raw: PlacementInput['chestSpots'],
  label: string,
): ChestSpotRule | null {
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
  // Legacy `buildLab` chest spots: the Z offset is not drawn around the
  // centre but on one side of it, alternating by spot index (`-1` for the
  // first, `+1` for the second) between `centerGap` and the body edge inset.
  const centerGap =
    raw.centerGap === undefined
      ? 0
      : readBoundedNumber(raw.centerGap, `${label} centerGap`, { minimum: 0 })
  return Object.freeze({ min, max, inset, centerGap })
}

/**
 * Read and validate the placement constraints of a definition. Unknown fields
 * throw so a typo in a definition fails loudly instead of being ignored.
 */
function readPlacement(definition: Readonly<StructureDefinition>) {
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
  const openings = readOpeningSpec(raw.openings, `${label} openings`)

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

function readRoofExpand(
  raw: { width?: number; depth?: number } | null | undefined,
  label: string,
) {
  if (raw === undefined || raw === null) {
    return Object.freeze({ width: 0, depth: 0 })
  }
  assertPlainObject(raw, `${label} expand`)
  assertKnownFields(raw, EXPAND_FIELDS, `${label} expand`)
  return Object.freeze({
    width:
      raw.width === undefined
        ? 0
        : readBoundedNumber(raw.width, `${label} expand width`, {
            minimum: 0,
          }),
    depth:
      raw.depth === undefined
        ? 0
        : readBoundedNumber(raw.depth, `${label} expand depth`, {
            minimum: 0,
          }),
  })
}

function readRoofFlag(value: unknown, label: string) {
  if (typeof value !== 'boolean') {
    throw new TypeError(`${label} beforeDecor must be a boolean`)
  }
  return value
}

/**
 * Read the optional roof of a building definition: either the legacy single
 * slab (`{ expand, thickness }`, `kind: 'slab'`) grown by `expand` over the
 * building body, or the legacy warehouse bands (`{ expand, thickness, bands }`,
 * `kind: 'bands'`) — the skylight strips of `buildWarehouse` (`strip`, the
 * narrower `middle` strip, and the `overhang` past the body edge). A definition
 * without roof (the ruin) returns null.
 *
 * `beforeDecor` places the roof colliders right after the wall colliders and
 * before the decor colliders, the emission order of the legacy house, bunker
 * and tower builders (roof slab first, then parapets / chimney / roof plots).
 * Without it the roof comes after the decor, like the legacy warehouse
 * (pillars, then skylight bands) and lab (partitions, then roof).
 */
function readRoof(definition: Readonly<StructureDefinition>): Roof | null {
  // Set on every building definition.
  const raw = definition.structural!.roof
  if (raw === undefined || raw === null) return null
  const label = `Definition "${definition.id}" structural roof`
  assertPlainObject(raw, label)
  const banded = raw.bands !== undefined && raw.bands !== null
  assertKnownFields(raw, banded ? BAND_ROOF_FIELDS : ROOF_FIELDS, label)

  const expand = readRoofExpand(raw.expand, label)
  const thickness = readBoundedNumber(raw.thickness, `${label} thickness`, {
    minimum: 0,
    exclusiveMinimum: true,
  })
  const beforeDecor =
    raw.beforeDecor === undefined ? false : readRoofFlag(raw.beforeDecor, label)
  if (!banded) {
    return Object.freeze({
      kind: ROOF_KINDS.SLAB,
      expand,
      thickness,
      beforeDecor,
    })
  }

  assertPlainObject(raw.bands, `${label} bands`)
  const bands = raw.bands!
  assertKnownFields(bands, BAND_FIELDS, `${label} bands`)
  return Object.freeze({
    kind: ROOF_KINDS.BANDS,
    expand,
    thickness,
    beforeDecor,
    strip: readBoundedNumber(bands.strip, `${label} bands strip`, {
      minimum: 0,
      exclusiveMinimum: true,
    }),
    middle: readBoundedNumber(bands.middle, `${label} bands middle`, {
      minimum: 0,
      exclusiveMinimum: true,
    }),
    overhang: readBoundedNumber(bands.overhang, `${label} bands overhang`, {
      minimum: 0,
    }),
  })
}

/** Read the selection weight of a definition; weight 0 means never picked. */
function readWeight(definition: Readonly<StructureDefinition>) {
  const weight = definition.generation.weight
  readBoundedNumber(weight, `Definition "${definition.id}" weight`, {
    minimum: 0,
  })
  return weight
}

function normalizeSeed(seedInput: unknown) {
  const raw =
    seedInput === undefined || seedInput === null ? '' : String(seedInput)
  return raw.toUpperCase().slice(0, MAX_SEED_LENGTH) || DEFAULT_SEED
}

/**
 * Legacy theme selection: `themeFor(seed) = THEMES[seed % THEMES.length]`.
 *
 * @param seed Unsigned 32-bit numeric seed.
 * @returns Frozen theme from `data/themes.js`.
 */
export function themeForSeed(seed: number): ThemeDefinition {
  return THEMES[seed % THEMES.length]
}

/**
 * Resolve a forced theme id against the theme table.
 *
 * @param themeId Theme id from `data/themes.js`.
 * @returns Frozen theme from `data/themes.js`.
 * @throws TypeError When the theme id is not a non-empty string.
 * @throws RangeError When the theme id is unknown.
 */
export function resolveThemeId(themeId: string): ThemeDefinition {
  if (typeof themeId !== 'string' || themeId.length === 0) {
    throw new TypeError('World generator theme must be a non-empty theme id')
  }
  const theme = THEMES.find((entry) => entry.id === themeId)
  if (theme === undefined) {
    throw new RangeError(
      `Unknown world theme "${themeId}"; expected one of ${THEMES.map((entry) => entry.id).join(', ')}`,
    )
  }
  return theme
}

function resolveTheme(seed: number, requestedTheme: string | null | undefined) {
  if (requestedTheme === undefined || requestedTheme === null) {
    return themeForSeed(seed)
  }
  return resolveThemeId(requestedTheme)
}

/**
 * Definitions the generator uses for a theme, as `{ definition, weight }`
 * entries in registry (registration) order: every theme-eligible building and
 * prop definition with a positive weight. Weight-0 definitions and
 * definitions restricted to other themes never take part, so they are not
 * part of the pool.
 *
 * Buildings are picked by weight during the placement loop; props are placed
 * after the building loop by their `generation.placement.steps` (legacy
 * accessory block). Both live in the same pool so the world save can verify
 * the whole pool (order and versions) in one snapshot.
 */
function listPoolEntries(registry: StructureRegistry, themeId: string) {
  const theme = resolveThemeId(themeId)
  const entries: {
    definition: Readonly<StructureDefinition>
    weight: number
  }[] = []
  for (const definition of registry.list({ theme: theme.id })) {
    const weight = readWeight(definition)
    if (weight > 0) entries.push({ definition, weight })
  }
  return entries
}

/**
 * The draw pool of a theme: the exact definitions `generate()` picks from, in
 * the order it picks them. Returning the list (not a copy of the definitions)
 * lets a world save record the pool a world was generated with: the pool order
 * and the version of every definition in it are part of what determines the
 * generated structures.
 *
 * @param themeId Theme id from `data/themes.js`.
 * @returns Frozen list of frozen definitions, in draw order.
 */
export function drawPoolFor(
  registry: StructureRegistry,
  themeId: string,
): readonly Readonly<StructureDefinition>[] {
  return Object.freeze(
    listPoolEntries(registry, themeId).map((entry) => entry.definition),
  )
}

const cellIndex = (i: number, j: number) => j * MAP_SIZE + i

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
  occupancy: Int8Array,
  i0: number,
  j0: number,
  widthTiles: number,
  depthTiles: number,
  clearance: number,
  margin: number,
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

function markArea(
  occupancy: Int8Array,
  i0: number,
  j0: number,
  widthTiles: number,
  depthTiles: number,
) {
  for (let j = j0; j < j0 + depthTiles; j++) {
    for (let i = i0; i < i0 + widthTiles; i++) {
      occupancy[cellIndex(i, j)] = OCCUPANCY.STRUCTURE
    }
  }
}

/** Draw an integer range; a fixed range consumes no random draw. */
function drawInt(rng: GenerationRng, min: number, max: number) {
  return min === max ? min : rng.int(min, max)
}

/** Draw a float range; a fixed range consumes no random draw. */
function drawRange(rng: GenerationRng, min: number, max: number) {
  return min === max ? min : rng.range(min, max)
}

/**
 * Weighted definition pick: one `rng.next()` draw against the cumulative
 * weights, in registry order. Returns null when no definition has a weight.
 */
function pickDefinition<T extends { weight: number }>(
  entries: readonly T[],
  rng: GenerationRng,
) {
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

/**
 * World-owned border colliders: the four solid boxes framing the playable area
 * (legacy `genWorld` L851-856, `kind: 'border'`). They come first in the flat
 * collider collection so collision resolution iterates them before every
 * building collider, exactly like the legacy. They are not structures: no
 * owning `Building` / `Prop`, `structureId: null`. The decorative buttresses
 * the legacy adds right after are visual only (`solid: false`) and produce no
 * collider. No random draw is consumed.
 */
function createBorderColliders() {
  const { offset, thickness, height, length } = WORLD_BORDER
  const boxes = [
    { x: -WORLD_HALF_EXTENT - offset, z: 0, width: thickness, depth: length },
    { x: WORLD_HALF_EXTENT + offset, z: 0, width: thickness, depth: length },
    { x: 0, z: -WORLD_HALF_EXTENT - offset, width: length, depth: thickness },
    { x: 0, z: WORLD_HALF_EXTENT + offset, width: length, depth: thickness },
  ]
  return boxes.map((box) =>
    Collider.fromBox({
      kind: 'border',
      map: true,
      structureId: null,
      x: box.x,
      y: 0,
      z: box.z,
      width: box.width,
      height,
      depth: box.depth,
    }),
  )
}

function roofSlabCollider(
  roof: Roof,
  bounds: BuildingBounds,
  z: number,
  slabDepth: number,
) {
  const { id, x, width, height } = bounds
  return Collider.fromBox({
    kind: 'roof',
    map: false,
    structureId: id,
    x,
    y: height,
    z,
    width: width + roof.expand.width,
    height: roof.thickness,
    depth: slabDepth,
  })
}

/** Roof colliders of a building: one slab, or the legacy warehouse bands. */
function createRoofColliders(roof: Roof, bounds: BuildingBounds) {
  if (roof.kind !== ROOF_KINDS.BANDS) {
    const { z, depth } = bounds
    return [roofSlabCollider(roof, bounds, z, depth + roof.expand.depth)]
  }
  return roofBands(roof, bounds).map((band) =>
    roofSlabCollider(roof, bounds, band.z, band.depth),
  )
}

/**
 * Colliders of a building instance, in the legacy emission order: the wall
 * segments cut around the rolled openings, the optional solid roof from
 * `structural.roof` (before or after the decor depending on `beforeDecor`),
 * and the decor boxes rolled by the building modules.
 */
function createBuildingColliders(
  definition: Readonly<StructureDefinition>,
  roof: Roof | null,
  bounds: BuildingBounds,
  openings: readonly Opening[],
  decor: BuildingDecor,
): ColliderData[] {
  const colliders: ColliderData[] = createWallColliders(
    definition,
    bounds,
    openings,
  )
  const roofFirst = roof !== null && roof.beforeDecor
  if (roofFirst) {
    for (const collider of createRoofColliders(roof, bounds)) {
      colliders.push(collider)
    }
  }
  for (const collider of decor.colliders) colliders.push(collider)
  if (roof !== null && !roofFirst) {
    for (const collider of createRoofColliders(roof, bounds)) {
      colliders.push(collider)
    }
  }
  return colliders
}

/**
 * Chest spots of a building instance (legacy `for (let i = 0; i < rng.int(min,
 * max); i++)`): the legacy loop condition re-rolls the count on every
 * iteration, so the roll happens before each spot and stops as soon as the
 * rolled count is not greater than the number of spots already placed. The
 * quirk is part of the draw-order contract and is preserved as-is (§8).
 */
function createChestSpots(
  definition: Readonly<StructureDefinition>,
  chestSpots: ChestSpotRule | null,
  rng: GenerationRng,
  bounds: Pick<BuildingBounds, 'x' | 'z' | 'width' | 'depth'>,
) {
  if (chestSpots === null || chestSpots.max === 0) return []

  const spanX = bounds.width / 2 - chestSpots.inset
  const spanZ = bounds.depth / 2 - chestSpots.inset
  if (spanX <= 0 || spanZ <= 0) {
    throw new RangeError(
      `Definition "${definition.id}" chestSpots inset leaves no room inside the building body`,
    )
  }

  const spots: ChestSpot[] = []
  for (
    let index = 0;
    index < drawInt(rng, chestSpots.min, chestSpots.max);
    index++
  ) {
    const x = bounds.x + rng.range(-spanX, spanX)
    const z =
      chestSpots.centerGap > 0
        ? bounds.z +
          (index % 2 === 0 ? -1 : 1) * rng.range(chestSpots.centerGap, spanZ)
        : bounds.z + rng.range(-spanZ, spanZ)
    spots.push({ x, z, inside: true })
  }
  return spots
}

function readCount(value: number, label: string) {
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
 */
function createInstanceId(
  definitionId: string,
  seedHex: string,
  themeId: string,
  i0: number,
  j0: number,
): string {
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
 *    roll, the openings, the decor modules (a warehouse decor rolls its
 *    stashed crates into `pendingProps`) and the chest spot count and
 *    positions.
 * 3. once the building loop is over: the legacy accessory block, replayed by
 *    `PropPlacer` — one `rng.shuffle` of the free tiles, then every prop step
 *    of the pool sorted by legacy `order` (containers, rocks, trees,
 *    palisades, barrels, crates, road lamps, attached warehouse crates, plaza
 *    lamps).
 *
 * The enemy spawn candidates are derived after every building and prop draw
 * from their own `SeededRandom` stream (`createEnemySpawnCandidates`), so they
 * never change what a seed places.
 */
export class WorldGenerator {
  #registry: StructureRegistry
  #buildingCount: number
  #buildingCountSpread: number

  /**
   * @param options.registry
   *   Registry the generator reads definitions from and creates instances in.
   * @param options.buildingCount Base number of buildings placed
   *   (legacy: 9).
   * @param options.buildingCountSpread Extra buildings rolled with
   *   `rng.int(0, spread)` (legacy: 3).
   */
  constructor({
    registry,
    buildingCount = DEFAULT_BUILDING_COUNT,
    buildingCountSpread = DEFAULT_BUILDING_COUNT_SPREAD,
  }: {
    registry: StructureRegistry
    buildingCount?: number
    buildingCountSpread?: number
  }) {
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

  /** Base number of buildings placed; exposed read-only for world saves. */
  get buildingCount() {
    return this.#buildingCount
  }

  /**
   * Upper bound of the extra buildings rolled with `rng.int(0, spread)`;
   * exposed read-only for world saves.
   */
  get buildingCountSpread() {
    return this.#buildingCountSpread
  }

  /**
   * Generate a world from a seed and an optional theme.
   *
   * @param seedInput Raw seed submitted by the player.
   * @param options.theme Theme id to force; defaults to the legacy
   *   `themeFor(seed)` selection.
   * @returns `WorldGeneration` result validated by `World.regenerate()`.
   */
  generate(seedInput: unknown, options: GenerateOptions = {}): GeneratedWorld {
    assertPlainObject(options, 'World generator options')
    assertKnownFields(options, GENERATE_OPTIONS, 'World generator options')

    const seedStr = normalizeSeed(seedInput)
    const seed = hashSeed(seedStr)
    const rng = new SeededRandom(seed)
    const theme = resolveTheme(seed, options.theme)

    const pool = listPoolEntries(this.#registry, theme.id)
    const entries = pool
      .filter(
        ({ definition }) =>
          definition.category === STRUCTURE_CATEGORIES.BUILDING,
      )
      .map(({ definition, weight }) => ({
        definition,
        weight,
        placement: readPlacement(definition),
        roof: readRoof(definition),
      }))
    const propEntries = pool
      .filter(
        ({ definition }) => definition.category === STRUCTURE_CATEGORIES.PROP,
      )
      .map(({ definition }) => ({
        definition,
        steps: readPropSteps(definition),
      }))

    const occupancy = createOccupancyGrid()
    const structures: (Building | Prop)[] = []
    const colliders = createBorderColliders()
    const chestSpots: ChestSpot[] = []
    const pendingProps: PendingProp[] = []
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
      const decor = createBuildingDecor(definition, rng, bounds, roof)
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
      pendingProps.push(...decor.pendingProps)
      for (const collider of structure.colliders) colliders.push(collider)
      placed += 1
    }

    const placer = new PropPlacer({
      occupancy,
      rng,
      registry: this.#registry,
      seedHex,
      themeId: theme.id,
    })
    const props = placer.placeAll(propEntries, pendingProps)
    const environment: Record<string, Prop[]> = {}
    for (const prop of props) {
      structures.push(prop)
      for (const collider of prop.colliders) colliders.push(collider)
      if (prop.environmentKind !== null) {
        const kind = prop.environmentKind
        if (environment[kind] === undefined) environment[kind] = []
        environment[kind].push(prop)
      }
    }

    const enemySpawnCandidates = createEnemySpawnCandidates({
      seedStr,
      colliders,
    })

    return {
      seedStr,
      seed,
      theme,
      structures,
      colliders,
      spawn: { x: DEFAULT_SPAWN.x, z: DEFAULT_SPAWN.z },
      enemySpawnCandidates,
      chestSpots,
      keyLocations: WORLD_KEY_LOCATIONS.map((location) => ({ ...location })),
      environment,
      occupancy,
    }
  }
}
