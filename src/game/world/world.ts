import type { KingdomScene } from './royaume/plan.ts'
import { groundHeight, PLAY } from './royaume/ground.ts'
import type { ChestStyle } from '../data/loot-models.ts'
import {
  collideCircle,
  collidersOfKind,
  rayEnemies,
  rayWorld,
  type CircleHit,
  type EnemyHit,
  type EnemyView,
  type RayHit,
} from './collision/collision-queries.ts'
import type { Collider } from './collision/collider.ts'
import { createMinimapData, type MinimapData } from './minimap-data.ts'
import { SpawnManager } from './spawn-manager.ts'
import {
  DEFAULT_SPAWN,
  MAP_SIZE,
  STRUCTURE_CATEGORIES,
  WORLD_HALF_EXTENT,
} from './world-constants.ts'
import { ColliderGrid } from './collision/collider-grid.ts'
import type { ThemeDefinition } from '../data/themes.ts'
import type {
  ChestSpot,
  GeneratedStructure,
  KeyLocation,
  Point,
  WorldLayout,
} from './scenario/types.ts'
import {
  BIOME_GROUND,
  BIOME_ROAD,
  type CraterSurface,
} from '../data/craters.ts'
import { CELL_SIZE, cellKey } from './scenario/roads.ts'
import { VERTEX_SPACING } from './scenario/terrain.ts'
import type { ColliderOwner } from './structures/structure.ts'

/** Shared empty list returned when a lookup finds nothing. */
const EMPTY_LIST: readonly never[] = Object.freeze([])

/** Sampling distance of rays against the relief, in metres. */
const TERRAIN_RAY_STEP = 0.25

/**
 * A structure instance produced by the generator. `World` only relies on the
 * common `Structure` contract (`id`, `definitionId`, `category`, `colliders`,
 * `dispose()`); the concrete `Building` and `Prop` classes live in
 * `structures/`.
 */
export interface StructureInstance extends GeneratedStructure {
  attachColliderOwner?(owner: ColliderOwner): unknown
  detachColliderOwner?(): void
}

/**
 * Output contract of a world generator. `World` adopts it as-is: it never
 * generates anything itself and never mutates the generated objects.
 */
export interface WorldGeneration {
  /** Normalized seed string. */
  seedStr: string
  /** Numeric seed (hash of `seedStr`). */
  seed: number
  /** Selected theme. */
  theme: ThemeDefinition
  /** Every generated structure instance. */
  structures: readonly StructureInstance[]
  /** Flat collider collection of the world. */
  colliders: readonly Collider[]
  /** Player spawn point. */
  spawn: Point
  /** Candidate enemy spawn points. */
  enemySpawnCandidates?: readonly Point[] | null
  /** Chest positions. */
  chestSpots?:
    | readonly (Point & {
        inside?: boolean
        table?: string
        style?: ChestStyle
        structureId?: string
      })[]
    | null
  /** Named important locations. */
  keyLocations?: readonly KeyLocation[] | null
  /** Tracked environment objects grouped by kind. */
  environment?: Readonly<Record<string, readonly StructureInstance[]>> | null
  /** `MAP_SIZE * MAP_SIZE` occupancy grid. */
  occupancy?: Int8Array | null
  layout?: WorldLayout | null
  /** The fixed map, drawn and collided from its own plan. */
  kingdom?: KingdomScene | null
}

export interface GenerateOptions {
  theme?: string
}

/**
 * A pure producer of generated worlds. `WorldGenerator` implements this
 * contract; tests may inject any object exposing `generate`.
 */
export interface WorldGeneratorLike {
  generate(seedInput: unknown, options?: GenerateOptions): WorldGeneration
  /** Exposed by `WorldGenerator` for world saves. */
  readonly registry?: unknown
  readonly buildingCount?: number
  readonly buildingCountSpread?: number
}

function assertNonEmptyString(value: unknown, label: string) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError(`${label} must be a non-empty string`)
  }
}

function assertPoint(value: Point, label: string) {
  if (
    value === null ||
    typeof value !== 'object' ||
    !Number.isFinite(value.x) ||
    !Number.isFinite(value.z)
  ) {
    throw new TypeError(`${label} must expose finite x and z coordinates`)
  }
}

function assertStructure(
  structure: StructureInstance,
  colliderSet: ReadonlySet<Collider>,
) {
  if (structure === null || typeof structure !== 'object') {
    throw new TypeError('Generated structures must be objects')
  }
  assertNonEmptyString(structure.id, 'Structure id')
  assertNonEmptyString(structure.definitionId, 'Structure definitionId')
  if (
    structure.category !== STRUCTURE_CATEGORIES.BUILDING &&
    structure.category !== STRUCTURE_CATEGORIES.PROP
  ) {
    throw new TypeError(
      `Structure "${structure.id}" has an unknown category: ${String((structure as { category: unknown }).category)}`,
    )
  }
  if (!Array.isArray(structure.colliders)) {
    throw new TypeError(
      `Structure "${(structure as { id: string }).id}" must expose a colliders array`,
    )
  }
  for (const collider of structure.colliders) {
    if (!colliderSet.has(collider)) {
      throw new Error(
        `Structure "${structure.id}" owns a collider missing from the flat collider collection`,
      )
    }
  }
  if (typeof structure.dispose !== 'function') {
    const { id } = structure as { id: string }
    throw new TypeError(`Structure "${id}" must expose dispose()`)
  }
}

function collectColliders(colliders: readonly Collider[]) {
  if (!Array.isArray(colliders)) {
    throw new TypeError('Generated colliders must be an array')
  }
  const colliderSet = new Set<Collider>()
  for (const collider of colliders) {
    if (collider === null || typeof collider !== 'object') {
      throw new TypeError('Generated colliders must be objects')
    }
    if (colliderSet.has(collider)) {
      throw new Error('Generated colliders must not contain duplicates')
    }
    colliderSet.add(collider)
  }
  return colliderSet
}

function collectStructures(
  structures: readonly StructureInstance[],
  colliderSet: ReadonlySet<Collider>,
) {
  if (!Array.isArray(structures)) {
    throw new TypeError('Generated structures must be an array')
  }

  const structuresById = new Map<string, StructureInstance>()
  const buildings: StructureInstance[] = []
  const props: StructureInstance[] = []
  // The lists are pushed to here, then frozen below.
  const structuresByDefinition = new Map<string, StructureInstance[]>()

  for (const structure of structures) {
    assertStructure(structure, colliderSet)
    if (structuresById.has(structure.id)) {
      throw new Error(`Duplicate structure instance id: "${structure.id}"`)
    }
    structuresById.set(structure.id, structure)
    if (structure.category === STRUCTURE_CATEGORIES.BUILDING) {
      buildings.push(structure)
    } else {
      props.push(structure)
    }
    const sameDefinition = structuresByDefinition.get(structure.definitionId)
    if (sameDefinition) {
      sameDefinition.push(structure)
    } else {
      structuresByDefinition.set(structure.definitionId, [structure])
    }
  }

  for (const [definitionId, list] of structuresByDefinition) {
    // Nothing pushes to a frozen list: a removal replaces it.
    structuresByDefinition.set(
      definitionId,
      Object.freeze(list) as StructureInstance[],
    )
  }

  return {
    structuresById,
    structures: Object.freeze(structures.slice()),
    buildings: Object.freeze(buildings),
    props: Object.freeze(props),
    structuresByDefinition,
  }
}

function collectEnvironment(
  environment: WorldGeneration['environment'],
  structuresById: ReadonlyMap<string, StructureInstance>,
) {
  const byKind = new Map<string, readonly StructureInstance[]>()
  const kinds: string[] = []

  if (environment === undefined || environment === null) {
    return { byKind, kinds: Object.freeze(kinds) }
  }
  if (typeof environment !== 'object' || Array.isArray(environment)) {
    throw new TypeError(
      'Generated environment must map a kind to its structure instances',
    )
  }

  for (const [kind, list] of Object.entries(environment)) {
    assertNonEmptyString(kind, 'Environment kind')
    if (!Array.isArray(list)) {
      throw new TypeError(
        `Environment "${kind}" must be an array of structures`,
      )
    }
    for (const structure of list) {
      if (
        structure === null ||
        typeof structure !== 'object' ||
        structuresById.get(structure.id) !== structure
      ) {
        throw new Error(
          `Environment "${kind}" references a structure unknown to the world`,
        )
      }
    }
    byKind.set(kind, Object.freeze(list.slice()))
    kinds.push(kind)
  }

  return { byKind, kinds: Object.freeze(kinds) }
}

function collectChestSpots(
  chestSpots: WorldGeneration['chestSpots'],
): readonly Readonly<ChestSpot>[] {
  if (chestSpots === undefined || chestSpots === null) return EMPTY_LIST
  if (!Array.isArray(chestSpots)) {
    throw new TypeError('Generated chestSpots must be an array')
  }
  return Object.freeze(
    chestSpots.map((spot, index) => {
      assertPoint(spot, `Generated chest spot #${index}`)
      if (spot.inside !== undefined && typeof spot.inside !== 'boolean') {
        throw new TypeError(
          `Generated chest spot #${index} has a non-boolean inside flag`,
        )
      }
      return Object.freeze({
        x: spot.x,
        z: spot.z,
        inside: spot.inside === true,
        ...(spot.table && { table: spot.table }),
        ...(spot.style && { style: spot.style }),
        ...(spot.structureId && { structureId: spot.structureId }),
      })
    }),
  )
}

function collectPoints(
  points: readonly Point[] | null | undefined,
  label: string,
): readonly Readonly<Point>[] {
  if (points === undefined || points === null) return EMPTY_LIST
  if (!Array.isArray(points)) {
    throw new TypeError(`Generated ${label} must be an array`)
  }
  return Object.freeze(
    points.map((point, index) => {
      assertPoint(point, `Generated ${label} #${index}`)
      return Object.freeze({ x: point.x, z: point.z })
    }),
  )
}

function collectKeyLocations(keyLocations: WorldGeneration['keyLocations']) {
  if (keyLocations === undefined || keyLocations === null) {
    return {
      list: EMPTY_LIST,
      byId: new Map<string, Readonly<KeyLocation>>(),
    }
  }
  if (!Array.isArray(keyLocations)) {
    throw new TypeError('Generated keyLocations must be an array')
  }
  const byId = new Map<string, Readonly<KeyLocation>>()
  const list = keyLocations.map((location, index) => {
    if (location === null || typeof location !== 'object') {
      throw new TypeError(`Generated key location #${index} must be an object`)
    }
    assertNonEmptyString(location.id, `Generated key location #${index} id`)
    assertPoint(location, `Generated key location "${location.id}"`)
    if (byId.has(location.id)) {
      throw new Error(`Duplicate key location id: "${location.id}"`)
    }
    const entry = Object.freeze({
      id: location.id,
      x: location.x,
      z: location.z,
    })
    byId.set(entry.id, entry)
    return entry
  })
  return { list: Object.freeze(list), byId }
}

/**
 * Validate a generation output and normalize it into the immutable state a
 * `World` adopts. Throws on any invalid or inconsistent entry so a broken
 * generation never replaces a valid world.
 *
 * @returns Normalized world state.
 */
function normalizeGeneration(generation: WorldGeneration) {
  if (generation === null || typeof generation !== 'object') {
    throw new TypeError('World generation must return an object')
  }
  assertNonEmptyString(generation.seedStr, 'Generated seedStr')
  if (
    !Number.isInteger(generation.seed) ||
    generation.seed < 0 ||
    generation.seed > 0xffffffff
  ) {
    throw new TypeError('Generated seed must be an unsigned 32-bit integer')
  }
  if (
    generation.theme === null ||
    typeof generation.theme !== 'object' ||
    typeof generation.theme.id !== 'string' ||
    generation.theme.id.length === 0
  ) {
    throw new TypeError('Generated theme must be an object with a non-empty id')
  }

  const colliderSet = collectColliders(generation.colliders)
  const structureState = collectStructures(generation.structures, colliderSet)
  const environmentState = collectEnvironment(
    generation.environment,
    structureState.structuresById,
  )
  const keyLocationState = collectKeyLocations(generation.keyLocations)
  assertPoint(generation.spawn, 'Generated spawn')

  let occupancy: Int8Array | null = null
  if (generation.occupancy !== undefined && generation.occupancy !== null) {
    if (
      !(generation.occupancy instanceof Int8Array) ||
      generation.occupancy.length !== MAP_SIZE * MAP_SIZE
    ) {
      throw new TypeError(
        `Generated occupancy must be an Int8Array of ${MAP_SIZE * MAP_SIZE} cells`,
      )
    }
    occupancy = generation.occupancy
  }

  return {
    seedStr: generation.seedStr,
    seed: generation.seed,
    theme: generation.theme,
    structures: structureState.structures,
    buildings: structureState.buildings,
    props: structureState.props,
    structuresById: structureState.structuresById,
    structuresByDefinition: structureState.structuresByDefinition,
    colliders: generation.colliders.slice(),
    spawn: Object.freeze({ x: generation.spawn.x, z: generation.spawn.z }),
    enemySpawnCandidates: collectPoints(
      generation.enemySpawnCandidates,
      'enemySpawnCandidates',
    ),
    chestSpots: collectChestSpots(generation.chestSpots),
    keyLocations: keyLocationState.list,
    keyLocationsById: keyLocationState.byId,
    environment: environmentState.byKind,
    environmentKinds: environmentState.kinds,
    occupancy,
    layout: generation.layout ?? null,
    kingdom: generation.kingdom ?? null,
  }
}

/**
 * Central owner of the generated environment of a run.
 *
 * The world stores the seed, the theme, the structure instances, the flat
 * collider collection, the spawn data and the minimap data. It never owns the
 * player, enemies or any other gameplay entity, and it never renders anything.
 * Generation itself belongs to an injected generator (`WorldGenerator`), so
 * the runtime state stays separated from the generation logic.
 */
export class World {
  #generator: WorldGeneratorLike | null
  #disposed = false
  #generated = false
  #seedStr = ''
  #seed = 0
  #theme: ThemeDefinition | null = null
  #structures: readonly StructureInstance[] = EMPTY_LIST
  #buildings: readonly StructureInstance[] = EMPTY_LIST
  #props: readonly StructureInstance[] = EMPTY_LIST
  #structuresById = new Map<string, StructureInstance>()
  #structuresByDefinition = new Map<string, readonly StructureInstance[]>()
  #environment = new Map<string, readonly StructureInstance[]>()
  #environmentKinds: readonly string[] = EMPTY_LIST
  #colliders: Collider[] = []
  #collidersView: readonly Collider[] | null = null
  #spawn: Readonly<Point> = Object.freeze({
    x: DEFAULT_SPAWN.x,
    z: DEFAULT_SPAWN.z,
  })
  #enemySpawnCandidates: readonly Readonly<Point>[] = EMPTY_LIST
  #chestSpots: readonly Readonly<ChestSpot>[] = EMPTY_LIST
  #keyLocations: readonly Readonly<KeyLocation>[] = EMPTY_LIST
  #keyLocationsById = new Map<string, Readonly<KeyLocation>>()
  #occupancy: Int8Array | null = null
  #layout: WorldLayout | null = null
  #kingdom: KingdomScene | null = null
  /** Built on the first query of a scenario world, dropped on any change. */
  #grid: ColliderGrid | null = null
  /** Road-grid cells under a road or a path, filled by the first crater. */
  #paved: Set<number> | null = null
  #spawnManager = new SpawnManager()
  #minimap: Readonly<MinimapData> | null = null

  /**
   * @param options.generator Producer used by
   *   `regenerate()`. Without one the world stays empty and cannot regenerate.
   */
  constructor({
    generator = null,
  }: { generator?: WorldGeneratorLike | null } = {}) {
    if (generator !== null && typeof generator.generate !== 'function') {
      throw new TypeError(
        'World generator must expose a generate(seedInput, options) method',
      )
    }
    this.#generator = generator
  }

  /**
   * Generator injected in the constructor, or null when the world was built
   * without one. Read-only: the generator is never swapped after creation.
   */
  get generator() {
    return this.#generator
  }

  /** True once a generation has been adopted and not disposed since. */
  get isGenerated() {
    return this.#generated
  }

  /** True once `dispose()` has run. */
  get isDisposed() {
    return this.#disposed
  }

  /** Normalized seed string of the current generation, empty before one. */
  get seedStr() {
    return this.#seedStr
  }

  /** Numeric seed of the current generation, zero before one. */
  get seed() {
    return this.#seed
  }

  /** Selected theme of the current generation, null before one. */
  get theme(): ThemeDefinition | null {
    return this.#theme
  }

  /** Read-only view of every structure instance of the world. */
  get structures(): readonly StructureInstance[] {
    return this.#structures
  }

  /** Read-only view of the building instances of the world. */
  get buildings(): readonly StructureInstance[] {
    return this.#buildings
  }

  /** Read-only view of the prop instances of the world. */
  get props(): readonly StructureInstance[] {
    return this.#props
  }

  /**
   * Flat collider collection used by collision queries, as a frozen read-only
   * snapshot. Colliders are registered and removed through `addCollider()`,
   * `removeCollider()` or `removeStructure()`, never by mutating this array.
   * The snapshot identity is stable until the collection changes.
   */
  get colliders(): readonly Collider[] {
    if (this.#collidersView === null) {
      this.#collidersView = Object.freeze(this.#colliders.slice())
    }
    return this.#collidersView
  }

  /** Number of registered colliders. */
  get colliderCount() {
    return this.#colliders.length
  }

  /** Player spawn point of the current generation. */
  get spawn(): Readonly<Point> {
    return this.#spawn
  }

  /** Candidate enemy spawn points exposed to future spawn systems. */
  get enemySpawnCandidates(): readonly Readonly<Point>[] {
    return this.#enemySpawnCandidates
  }

  /** Chest positions of the current generation. */
  get chestSpots(): readonly Readonly<ChestSpot>[] {
    return this.#chestSpots
  }

  /** Named important world locations. */
  get keyLocations(): readonly Readonly<KeyLocation>[] {
    return this.#keyLocations
  }

  /** Kind identifiers of the tracked environment objects. */
  get environmentKinds(): readonly string[] {
    return this.#environmentKinds
  }

  /**
   * Spawn responsibility of the world: player spawn, enemy spawn candidates,
   * chest spawn positions, valid-placement checks and world boundary helpers.
   * The manager reads the world's live collider collection.
   */
  get spawnManager() {
    return this.#spawnManager
  }

  /**
   * Frozen logical minimap snapshot of the current generation (projected
   * footprints, road and plaza geometry, markers), or null before generation
   * and after `dispose()`. Rebuilt lazily when the collider collection
   * changes, so it never keeps a stale footprint.
   */
  get minimap(): Readonly<MinimapData> | null {
    if (!this.#generated) return null
    if (this.#minimap === null) {
      this.#minimap = createMinimapData({
        colliders: this.#colliders,
        theme: this.#theme,
        spawn: this.#spawn,
        enemySpawnCandidates: this.#enemySpawnCandidates,
        chestSpots: this.#chestSpots,
        keyLocations: this.#keyLocations,
        roads: this.#layout?.roads,
        halfExtent: this.#bounds,
      })
    }
    return this.#minimap
  }

  /**
   * Defensive copy of the `MAP_SIZE * MAP_SIZE` occupancy grid, or null when
   * not generated. Mutating the returned grid never affects the world.
   */
  get occupancy() {
    return this.#occupancy === null ? null : this.#occupancy.slice()
  }

  /**
   * Roads, terrain and doorways of a scenario world (see
   * `scenario/types.ts`), or null for a flat world without them.
   */
  get layout(): WorldLayout | null {
    return this.#layout
  }

  /** Plan of the fixed map, or null for any other world. */
  get kingdom(): KingdomScene | null {
    return this.#kingdom
  }

  /** Half side of the playable square, in metres. */
  get halfExtent() {
    return this.#bounds ?? WORLD_HALF_EXTENT
  }

  /**
   * Ground height under `(x, z)`: the relief of the layout, else the legacy
   * flat ground.
   */
  heightAt(x: number, z: number): number {
    if (this.#kingdom) return groundHeight(x, z)
    return this.#layout?.terrain.heightAt(x, z) ?? 0
  }

  /** Whether the ground itself rises and falls. */
  get hasRelief() {
    return this.#layout !== null || this.#kingdom !== null
  }

  /** What a blast would hit there; `null` without terrain. */
  surfaceAt(x: number, z: number): CraterSurface | null {
    const layout = this.#layout
    if (!layout) return null
    const cell = (at: number) =>
      Math.floor((at + layout.halfExtent) / CELL_SIZE)
    const key = cellKey(cell(x), cell(z))
    const { id } = layout.biome
    return layout.roads.some((road) => cellKey(road.i, road.j) === key)
      ? (BIOME_ROAD[id] ?? 'soil')
      : (BIOME_GROUND[id] ?? 'soil')
  }

  /**
   * An explosion digs the ground of a scenario world. Roads, paths, the line
   * and the foot of everything built stay as they are.
   * @returns False when the ground did not move.
   */
  crater(x: number, z: number, radius: number, depth: number): boolean {
    const layout = this.#layout
    if (!layout) return false
    const cell = (at: number) =>
      Math.floor((at + layout.halfExtent) / CELL_SIZE)
    this.#paved ??= new Set([
      ...layout.roads.map((road) => cellKey(road.i, road.j)),
      ...layout.paths.flat().map((p) => cellKey(cell(p.x), cell(p.z))),
    ])
    const paved = this.#paved
    // A vertex shapes the triangles one spacing around it.
    const margin = VERTEX_SPACING
    const reach = radius + margin
    const colliders = this.#gridOrNull()?.near(x, z, reach) ?? this.#colliders
    const built = [
      ...colliders.map((c) => [c.minx, c.maxx, c.minz, c.maxz, c.miny]),
      ...layout.decor
        .filter(
          ({ min, max }) =>
            max[0] > x - reach &&
            min[0] < x + reach &&
            max[2] > z - reach &&
            min[2] < z + reach,
        )
        .map(({ min, max }) => [min[0], max[0], min[2], max[2], min[1]]),
    ]
    const keep = (vx: number, vz: number, height: number) =>
      Math.abs(vz - layout.rail.z) <= CELL_SIZE ||
      [-margin, margin].some((dx) =>
        [-margin, margin].some((dz) =>
          paved.has(cellKey(cell(vx + dx), cell(vz + dz))),
        ),
      ) ||
      built.some(
        ([minx, maxx, minz, maxz, miny]) =>
          vx > minx - margin &&
          vx < maxx + margin &&
          vz > minz - margin &&
          vz < maxz + margin &&
          miny < height + 1,
      )
    return layout.terrain.dig(x, z, radius, depth, keep)
  }

  /**
   * Regenerate the whole world from `seedInput` through the injected
   * generator.
   *
   * The generation is only applied once it has been validated: if the
   * generator throws or returns an invalid result, the previous world stays
   * untouched. On success every previous structure is disposed and every
   * previous collider, spawn point and lookup is replaced, so no stale object
   * survives. `options` is forwarded untouched to the generator.
   *
   * @param seedInput Raw seed submitted by the player.
   * @param options Generator options.
   * @returns This world, for chaining.
   */
  regenerate(seedInput: unknown, options: GenerateOptions = {}): World {
    this.#assertNotDisposed()
    if (this.#generator === null) {
      throw new Error(
        'World regeneration requires a generator; pass one to the World constructor',
      )
    }

    const next = normalizeGeneration(
      this.#generator.generate(seedInput, options),
    )

    this.#disposeContent()
    this.#adopt(next)
    return this
  }

  /**
   * Release everything the world owns: every structure is disposed, every
   * collider is dropped and every generated value is cleared. Idempotent; a
   * disposed world is inert and every query returns an empty result.
   */
  dispose() {
    if (this.#disposed) return
    this.#disposed = true
    this.#disposeContent()
  }

  /**
   * Look up a structure instance by its runtime id.
   */
  getStructure(instanceId: string): StructureInstance | null {
    return this.#structuresById.get(instanceId) ?? null
  }

  /**
   * List every instance built from a definition, in generation order.
   */
  getStructuresByDefinition(
    definitionId: string,
  ): readonly StructureInstance[] {
    return this.#structuresByDefinition.get(definitionId) ?? EMPTY_LIST
  }

  /**
   * List the tracked environment objects of one kind (barrels, crates, lamps…).
   */
  getEnvironment(kind: string): readonly StructureInstance[] {
    return this.#environment.get(kind) ?? EMPTY_LIST
  }

  /**
   * Look up a named world location.
   */
  getKeyLocation(id: string): Readonly<KeyLocation> | null {
    return this.#keyLocationsById.get(id) ?? null
  }

  /**
   * Circle versus the world colliders, with ground support detection and
   * optional movement resolution (legacy `collideCircle`). Exposed so gameplay
   * systems never iterate `world.colliders` themselves.
   *
   * The query reads the live collider collection. An empty or disposed world
   * is inert: it returns `{ hit: false, support: null }` and leaves `pos`
   * untouched.
   *
   * @param pos Circle centre; pushed out of the
   *   boxes when `doResolve` is true.
   * @param radius Circle radius.
   * @param feetY Y of the bottom of the body.
   * @param bodyHeight Height of the body.
   * @param doResolve Push `pos` out of every overlapping box.
   * @param out Optional
   *   reusable result object (allocation-free hot path).
   * @returns `hit` is true when a box
   *   overlaps the circle, `support` is the highest top the feet rest on.
   */
  collideCircle(
    pos: Point,
    radius: number,
    feetY: number,
    bodyHeight: number,
    doResolve: boolean = false,
    out: CircleHit | null = null,
  ): CircleHit {
    if (!this.#generated) {
      return collideCircle(
        EMPTY_LIST,
        pos,
        radius,
        feetY,
        bodyHeight,
        doResolve,
        out,
      )
    }
    const result = collideCircle(
      this.#gridOrNull()?.near(pos.x, pos.z, radius) ?? this.#colliders,
      pos,
      radius,
      feetY,
      bodyHeight,
      doResolve,
      out,
    )
    if (this.hasRelief) {
      // The relief carries the body wherever no box stands higher.
      const ground = this.heightAt(pos.x, pos.z)
      if (result.support === null || ground > result.support) {
        result.support = ground
      }
    }
    return result
  }

  /**
   * Ray versus the world colliders (legacy `rayWorld`): nearest alive
   * collider hit strictly closer than `maxT`, or the ground plane `y = 0`
   * when the ray goes down and hits it first.
   *
   * An empty or disposed world is inert and returns `null`.
   *
   * @param maxT Maximum distance.
   * @param skipCollider Collider ignored by the query.
   * @returns `ground`
   *   is true when the hit is the ground plane (`col` is then null), or null
   *   on a miss.
   */
  rayWorld(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxT: number,
    skipCollider: Collider | null = null,
    out: RayHit<Collider> | null = null,
  ): RayHit<Collider> | null {
    if (!this.#generated) return null
    const hit = rayWorld(
      this.#gridOrNull()?.along(ox, oz, dx, dz, maxT) ?? this.#colliders,
      ox,
      oy,
      oz,
      dx,
      dy,
      dz,
      maxT,
      skipCollider,
      out,
    )
    if (!this.hasRelief) return hit
    // March the relief up to the nearest box.
    const end = hit?.t ?? maxT
    for (let t = TERRAIN_RAY_STEP; t < end; t += TERRAIN_RAY_STEP) {
      const ground = this.heightAt(ox + dx * t, oz + dz * t)
      if (oy + dy * t >= ground) continue
      const result = out ?? ({} as RayHit<Collider>)
      result.t = t
      result.col = null
      result.ground = true
      return result
    }
    return hit
  }

  /**
   * Ray versus enemy cylinders (legacy `rayEnemies`). The world never owns
   * enemies: the caller passes plain enemy views (`{ x, y, z, radius, height }`,
   * optional `dead` flag) and the optional ignore list.
   *
   * An empty or disposed world is inert and returns `null`.
   *
   * @param enemies Candidate enemy views.
   * @param maxT Maximum distance.
   * @param ignore Enemies to skip.
   * @returns Nearest hit or null.
   */
  rayEnemies<E extends EnemyView>(
    enemies: readonly E[],
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxT: number,
    ignore: readonly E[] | null = null,
    out: EnemyHit<E> | null = null,
  ): EnemyHit<E> | null {
    if (!this.#generated) return null
    return rayEnemies(enemies, ox, oy, oz, dx, dy, dz, maxT, ignore, out)
  }

  /**
   * Colliders of one kind in collection order (category-filtered query), as
   * a frozen snapshot. Returns the shared empty list before generation, after
   * `dispose()` or when no collider matches.
   *
   * @param kind Legacy collider kind (`wall`, `roof`, `border`…).
   */
  collidersOfKind(kind: string): readonly Collider[] {
    if (!this.#generated) return EMPTY_LIST
    const matches = collidersOfKind(this.#colliders, kind)
    return matches.length === 0 ? EMPTY_LIST : Object.freeze(matches)
  }

  /**
   * Register a collider created at runtime. Duplicate registration is ignored.
   *
   * @returns True when the collider was added.
   */
  addCollider(collider: Collider): boolean {
    if (this.#disposed) return false
    if (collider === null || typeof collider !== 'object') {
      throw new TypeError('Collider must be an object')
    }
    if (this.#colliders.includes(collider)) return false
    this.#colliders.push(collider)
    this.#collidersView = null
    this.#grid = null
    this.#minimap = null
    return true
  }

  /**
   * Remove one collider from the world collection.
   *
   * @returns True when the collider was registered and removed.
   */
  removeCollider(collider: Collider): boolean {
    if (this.#disposed) return false
    if (collider === null || typeof collider !== 'object') return false
    return this.#removeColliders([collider]) > 0
  }

  /**
   * Remove a structure from the world: its colliders leave the collider
   * collection in the same operation, the instance is disposed and every
   * lookup and collection stops referencing it. Future destruction systems go
   * through this method instead of mutating the world collections directly.
   *
   * @returns True when the structure belonged to the world.
   */
  removeStructure(structure: StructureInstance): boolean {
    if (this.#disposed || structure === null || typeof structure !== 'object') {
      return false
    }
    if (this.#structuresById.get(structure.id) !== structure) return false

    this.#removeColliders(structure.colliders)
    structure.detachColliderOwner?.()
    structure.dispose()

    this.#structures = Object.freeze(
      this.#structures.filter((entry) => entry !== structure),
    )
    this.#buildings = Object.freeze(
      this.#buildings.filter((entry) => entry !== structure),
    )
    this.#props = Object.freeze(
      this.#props.filter((entry) => entry !== structure),
    )
    this.#structuresById.delete(structure.id)

    const sameDefinition = this.#structuresByDefinition.get(
      structure.definitionId,
    )
    if (sameDefinition) {
      const remaining = sameDefinition.filter((entry) => entry !== structure)
      if (remaining.length === 0) {
        this.#structuresByDefinition.delete(structure.definitionId)
      } else {
        this.#structuresByDefinition.set(
          structure.definitionId,
          Object.freeze(remaining),
        )
      }
    }

    for (const [kind, list] of this.#environment) {
      if (!list.includes(structure)) continue
      const remaining = list.filter((entry) => entry !== structure)
      if (remaining.length === 0) {
        this.#environment.delete(kind)
        this.#environmentKinds = Object.freeze(
          this.#environmentKinds.filter((entry) => entry !== kind),
        )
      } else {
        this.#environment.set(kind, Object.freeze(remaining))
      }
    }

    return true
  }

  /** Half side of a large map; `undefined` leaves the legacy size. */
  get #bounds() {
    return this.#layout?.halfExtent ?? (this.#kingdom ? PLAY : undefined)
  }

  /** Legacy worlds are small enough to scan; scenario maps are not. */
  #gridOrNull() {
    if (this.#layout === null && this.#kingdom === null) return null
    if (this.#grid === null) {
      const moving = new Set(
        this.#layout?.train.cars.map((car): string | null => car.structureId),
      )
      this.#grid = new ColliderGrid(this.#colliders, (collider) =>
        moving.has(collider.structureId),
      )
    }
    return this.#grid
  }

  #adopt(next: ReturnType<typeof normalizeGeneration>) {
    this.#grid = null
    this.#seedStr = next.seedStr
    this.#seed = next.seed
    this.#theme = next.theme
    this.#structures = next.structures
    this.#buildings = next.buildings
    this.#props = next.props
    this.#structuresById = next.structuresById
    this.#structuresByDefinition = next.structuresByDefinition
    this.#environment = next.environment
    this.#environmentKinds = next.environmentKinds
    this.#colliders = next.colliders
    this.#collidersView = null
    this.#grid = null
    this.#spawn = next.spawn
    this.#enemySpawnCandidates = next.enemySpawnCandidates
    this.#chestSpots = next.chestSpots
    this.#keyLocations = next.keyLocations
    this.#keyLocationsById = next.keyLocationsById
    this.#occupancy =
      next.occupancy === null ? null : Int8Array.from(next.occupancy)
    this.#layout = next.layout
    this.#kingdom = next.kingdom
    // A cached map comes back without the craters of the run before.
    this.#layout?.terrain.restore()
    this.#paved = null
    this.#spawnManager = new SpawnManager({
      colliders: this.#colliders,
      spawn: this.#spawn,
      enemySpawnCandidates: this.#enemySpawnCandidates,
      chestSpots: this.#chestSpots,
      keyLocations: this.#keyLocations,
      halfExtent: this.#bounds,
    })
    this.#minimap = null
    this.#generated = true

    for (const structure of next.structures) {
      structure.attachColliderOwner?.(this)
    }
  }

  #disposeContent() {
    this.#grid = null
    const previous = this.#structures
    this.#structures = EMPTY_LIST
    this.#buildings = EMPTY_LIST
    this.#props = EMPTY_LIST
    this.#structuresById = new Map()
    this.#structuresByDefinition = new Map()
    this.#environment = new Map()
    this.#environmentKinds = EMPTY_LIST
    this.#colliders = []
    this.#collidersView = null
    this.#grid = null
    this.#spawn = Object.freeze({ x: DEFAULT_SPAWN.x, z: DEFAULT_SPAWN.z })
    this.#enemySpawnCandidates = EMPTY_LIST
    this.#chestSpots = EMPTY_LIST
    this.#keyLocations = EMPTY_LIST
    this.#keyLocationsById = new Map()
    this.#occupancy = null
    this.#layout = null
    this.#kingdom = null
    this.#spawnManager = new SpawnManager()
    this.#minimap = null
    this.#seedStr = ''
    this.#seed = 0
    this.#theme = null
    this.#generated = false

    for (const structure of previous) {
      structure.detachColliderOwner?.()
      structure.dispose()
    }
  }

  #removeColliders(colliders: readonly Collider[]) {
    let removed = 0
    for (const collider of colliders) {
      const index = this.#colliders.indexOf(collider)
      if (index === -1) continue
      this.#colliders.splice(index, 1)
      removed += 1
    }
    if (removed > 0) {
      this.#collidersView = null
      this.#grid = null
      this.#minimap = null
    }
    return removed
  }

  #assertNotDisposed() {
    if (this.#disposed) {
      throw new Error('Cannot use a disposed world')
    }
  }
}
