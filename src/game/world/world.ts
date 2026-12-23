import {
  collideCircle,
  collidersOfKind,
  rayEnemies,
  rayWorld,
} from './collision/collision-queries.ts'
import { createMinimapData } from './minimap-data.ts'
import { SpawnManager } from './spawn-manager.ts'
import {
  DEFAULT_SPAWN,
  MAP_SIZE,
  STRUCTURE_CATEGORIES,
  WORLD_HALF_EXTENT,
} from './world-constants.ts'
import { ColliderGrid } from './collision/collider-grid.ts'

/** Shared empty list returned when a lookup finds nothing. */
const EMPTY_LIST = Object.freeze([])

/** Sampling distance of rays against the relief, in metres. */
const TERRAIN_RAY_STEP = 0.25

/**
 * @typedef {object} WorldPoint
 * @property {number} x
 * @property {number} z
 */

/**
 * @typedef {object} WorldChestSpot
 * @property {number} x
 * @property {number} z
 * @property {boolean} inside
 */

/**
 * @typedef {object} WorldLocation
 * @property {string} id
 * @property {number} x
 * @property {number} z
 */

/**
 * A structure instance produced by the generator. `World` only relies on the
 * common `Structure` contract (`id`, `definitionId`, `category`, `colliders`,
 * `dispose()`); the concrete `Building` and `Prop` classes live in
 * `structures/`.
 *
 * @typedef {object} StructureInstance
 * @property {string} id Unique runtime instance id, unique within a world.
 * @property {string} definitionId Id of the definition the instance was built from.
 * @property {'building'|'prop'} category Category of the instance.
 * @property {object[]} colliders Colliders owned by the instance.
 * @property {() => void} dispose Releases the instance resources.
 */

/**
 * Output contract of a world generator. `World` adopts it as-is: it never
 * generates anything itself and never mutates the generated objects.
 *
 * @typedef {object} WorldGeneration
 * @property {string} seedStr Normalized seed string.
 * @property {number} seed Numeric seed (hash of `seedStr`).
 * @property {{ id: string }} theme Selected theme.
 * @property {StructureInstance[]} structures Every generated structure instance.
 * @property {object[]} colliders Flat collider collection of the world.
 * @property {WorldPoint} spawn Player spawn point.
 * @property {WorldPoint[]} [enemySpawnCandidates] Candidate enemy spawn points.
 * @property {WorldChestSpot[]} [chestSpots] Chest positions.
 * @property {WorldLocation[]} [keyLocations] Named important locations.
 * @property {Record<string, StructureInstance[]>} [environment] Tracked environment objects grouped by kind.
 * @property {Int8Array|null} [occupancy] `MAP_SIZE * MAP_SIZE` occupancy grid.
 */

/**
 * A pure producer of generated worlds. `WorldGenerator` implements this
 * contract; tests may inject any object exposing `generate`.
 *
 * @typedef {object} WorldGeneratorLike
 * @property {(seedInput: unknown, options: object) => WorldGeneration} generate
 */

function assertNonEmptyString(value: string | any[], label: string) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError(`${label} must be a non-empty string`)
  }
}

function assertPoint(value: { x: unknown; z: unknown } | null, label: string) {
  if (
    value === null ||
    typeof value !== 'object' ||
    !Number.isFinite(value.x) ||
    !Number.isFinite(value.z)
  ) {
    throw new TypeError(`${label} must expose finite x and z coordinates`)
  }
}

function assertStructure(structure: { id: any; definitionId: any; category: string; colliders: any; dispose: any } | null, colliderSet: { has: (arg0: any) => any }) {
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
      `Structure "${structure.id}" has an unknown category: ${String(structure.category)}`,
    )
  }
  if (!Array.isArray(structure.colliders)) {
    throw new TypeError(
      `Structure "${structure.id}" must expose a colliders array`,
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
    throw new TypeError(`Structure "${structure.id}" must expose dispose()`)
  }
}

function collectColliders(colliders: any) {
  if (!Array.isArray(colliders)) {
    throw new TypeError('Generated colliders must be an array')
  }
  const colliderSet = new Set()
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

function collectStructures(structures: any[], colliderSet: Set<unknown>) {
  if (!Array.isArray(structures)) {
    throw new TypeError('Generated structures must be an array')
  }

  const structuresById = new Map()
  const buildings = []
  const props = []
  const structuresByDefinition = new Map()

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
    structuresByDefinition.set(definitionId, Object.freeze(list))
  }

  return {
    structuresById,
    structures: Object.freeze(structures.slice()),
    buildings: Object.freeze(buildings),
    props: Object.freeze(props),
    structuresByDefinition,
  }
}

function collectEnvironment(environment: { [s: string]: unknown } | ArrayLike<unknown> | null | undefined, structuresById: Map<any, any>) {
  const byKind = new Map()
  const kinds: any[] = []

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

function collectChestSpots(chestSpots: any[] | null | undefined) {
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
      })
    }),
  )
}

function collectPoints(points: any[] | null | undefined, label: string) {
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

function collectKeyLocations(keyLocations: any[] | null | undefined) {
  if (keyLocations === undefined || keyLocations === null) {
    return { list: EMPTY_LIST, byId: new Map() }
  }
  if (!Array.isArray(keyLocations)) {
    throw new TypeError('Generated keyLocations must be an array')
  }
  const byId = new Map()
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
 * @param {WorldGeneration} generation
 * @returns {object} Normalized world state.
 */
function normalizeGeneration(generation: WorldGeneration): object {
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

  let occupancy = null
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
  #generator
  #disposed = false
  #generated = false
  #seedStr = ''
  #seed = 0
  #theme = null
  #structures = EMPTY_LIST
  #buildings = EMPTY_LIST
  #props = EMPTY_LIST
  #structuresById = new Map()
  #structuresByDefinition = new Map()
  #environment = new Map()
  #environmentKinds = EMPTY_LIST
  #colliders = []
  #collidersView = null
  #spawn = Object.freeze({ x: DEFAULT_SPAWN.x, z: DEFAULT_SPAWN.z })
  #enemySpawnCandidates = EMPTY_LIST
  #chestSpots = EMPTY_LIST
  #keyLocations = EMPTY_LIST
  #keyLocationsById = new Map()
  #occupancy = null
  #layout = null
  /** Built on the first query of a scenario world, dropped on any change. */
  #grid = null
  #spawnManager = new SpawnManager()
  #minimap = null

  /**
   * @param {object} [options]
   * @param {WorldGeneratorLike|null} [options.generator] Producer used by
   *   `regenerate()`. Without one the world stays empty and cannot regenerate.
   */
  constructor({ generator = null }: { generator?: WorldGeneratorLike | null } = {}) {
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
  get theme() {
    return this.#theme
  }

  /** Read-only view of every structure instance of the world. */
  get structures() {
    return this.#structures
  }

  /** Read-only view of the building instances of the world. */
  get buildings() {
    return this.#buildings
  }

  /** Read-only view of the prop instances of the world. */
  get props() {
    return this.#props
  }

  /**
   * Flat collider collection used by collision queries, as a frozen read-only
   * snapshot. Colliders are registered and removed through `addCollider()`,
   * `removeCollider()` or `removeStructure()`, never by mutating this array.
   * The snapshot identity is stable until the collection changes.
   */
  get colliders() {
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
  get spawn() {
    return this.#spawn
  }

  /** Candidate enemy spawn points exposed to future spawn systems. */
  get enemySpawnCandidates() {
    return this.#enemySpawnCandidates
  }

  /** Chest positions of the current generation. */
  get chestSpots() {
    return this.#chestSpots
  }

  /** Named important world locations. */
  get keyLocations() {
    return this.#keyLocations
  }

  /** Kind identifiers of the tracked environment objects. */
  get environmentKinds() {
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
  get minimap() {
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
        halfExtent: this.#layout?.halfExtent,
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
  get layout() {
    return this.#layout
  }

  /** Half side of the playable square, in metres. */
  get halfExtent() {
    return this.#layout?.halfExtent ?? WORLD_HALF_EXTENT
  }

  /**
   * Ground height under `(x, z)`: the relief of the layout, else the legacy
   * flat ground.
   *
   * @param {number} x
   * @param {number} z
   * @returns {number}
   */
  heightAt(x: number, z: number): number {
    return this.#layout?.terrain.heightAt(x, z) ?? 0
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
   * @param {unknown} seedInput Raw seed submitted by the player.
   * @param {object} [options] Generator options.
   * @returns {World} This world, for chaining.
   */
  regenerate(seedInput: unknown, options: object = {}): World {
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
   *
   * @param {string} instanceId
   * @returns {StructureInstance|null}
   */
  getStructure(instanceId: string): StructureInstance | null {
    return this.#structuresById.get(instanceId) ?? null
  }

  /**
   * List every instance built from a definition, in generation order.
   *
   * @param {string} definitionId
   * @returns {readonly StructureInstance[]}
   */
  getStructuresByDefinition(definitionId: string): readonly StructureInstance[] {
    return this.#structuresByDefinition.get(definitionId) ?? EMPTY_LIST
  }

  /**
   * List the tracked environment objects of one kind (barrels, crates, lamps…).
   *
   * @param {string} kind
   * @returns {readonly StructureInstance[]}
   */
  getEnvironment(kind: string): readonly StructureInstance[] {
    return this.#environment.get(kind) ?? EMPTY_LIST
  }

  /**
   * Look up a named world location.
   *
   * @param {string} id
   * @returns {WorldLocation|null}
   */
  getKeyLocation(id: string): WorldLocation | null {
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
   * @param {{ x: number, z: number }} pos Circle centre; pushed out of the
   *   boxes when `doResolve` is true.
   * @param {number} radius Circle radius.
   * @param {number} feetY Y of the bottom of the body.
   * @param {number} bodyHeight Height of the body.
   * @param {boolean} [doResolve] Push `pos` out of every overlapping box.
   * @param {{ hit: boolean, support: number|null }|null} [out] Optional
   *   reusable result object (allocation-free hot path).
   * @returns {{ hit: boolean, support: number|null }} `hit` is true when a box
   *   overlaps the circle, `support` is the highest top the feet rest on.
   */
  collideCircle(pos: { x: number; z: number }, radius: number, feetY: number, bodyHeight: number, doResolve: boolean = false, out: { hit: boolean; support: number | null } | null = null): { hit: boolean; support: number | null } {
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
    if (this.#layout !== null) {
      // The relief carries the body wherever no box stands higher.
      const ground = this.#layout.terrain.heightAt(pos.x, pos.z)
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
   * @param {number} ox
   * @param {number} oy
   * @param {number} oz
   * @param {number} dx
   * @param {number} dy
   * @param {number} dz
   * @param {number} maxT Maximum distance.
   * @param {object|null} [skipCollider] Collider ignored by the query.
   * @param {{ t: number, col: object|null, ground: boolean }|null} [out]
   * @returns {{ t: number, col: object|null, ground: boolean }|null} `ground`
   *   is true when the hit is the ground plane (`col` is then null), or null
   *   on a miss.
   */
  rayWorld(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxT: number, skipCollider: object | null = null, out: { t: number; col: object | null; ground: boolean } | null = null): { t: number; col: object | null; ground: boolean } | null {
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
    if (this.#layout === null) return hit
    // March the relief up to the nearest box.
    const end = hit?.t ?? maxT
    for (let t = TERRAIN_RAY_STEP; t < end; t += TERRAIN_RAY_STEP) {
      const ground = this.#layout.terrain.heightAt(ox + dx * t, oz + dz * t)
      if (oy + dy * t >= ground) continue
      const result = out ?? {}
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
   * @param {readonly object[]} enemies Candidate enemy views.
   * @param {number} ox
   * @param {number} oy
   * @param {number} oz
   * @param {number} dx
   * @param {number} dy
   * @param {number} dz
   * @param {number} maxT Maximum distance.
   * @param {readonly object[]|null} [ignore] Enemies to skip.
   * @param {{ t: number, e: object }|null} [out]
   * @returns {{ t: number, e: object }|null} Nearest hit or null.
   */
  rayEnemies(enemies: readonly object[], ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxT: number, ignore: readonly object[] | null = null, out: { t: number; e: object } | null = null): { t: number; e: object } | null {
    if (!this.#generated) return null
    return rayEnemies(enemies, ox, oy, oz, dx, dy, dz, maxT, ignore, out)
  }

  /**
   * Colliders of one kind in collection order (category-filtered query), as
   * a frozen snapshot. Returns the shared empty list before generation, after
   * `dispose()` or when no collider matches.
   *
   * @param {string} kind Legacy collider kind (`wall`, `roof`, `border`…).
   * @returns {readonly object[]}
   */
  collidersOfKind(kind: string): readonly object[] {
    if (!this.#generated) return EMPTY_LIST
    const matches = collidersOfKind(this.#colliders, kind)
    return matches.length === 0 ? EMPTY_LIST : Object.freeze(matches)
  }

  /**
   * Register a collider created at runtime. Duplicate registration is ignored.
   *
   * @param {object} collider
   * @returns {boolean} True when the collider was added.
   */
  addCollider(collider: object): boolean {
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
   * @param {object} collider
   * @returns {boolean} True when the collider was registered and removed.
   */
  removeCollider(collider: object): boolean {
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
   * @param {StructureInstance} structure
   * @returns {boolean} True when the structure belonged to the world.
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
      const remaining = sameDefinition.filter((entry: any) => entry !== structure)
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
      const remaining = list.filter((entry: any) => entry !== structure)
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

  /** Legacy worlds are small enough to scan; scenario maps are not. */
  #gridOrNull() {
    if (this.#layout === null) return null
    if (this.#grid === null) {
      const moving = new Set(
        this.#layout.train.cars.map((car: { structureId: any }) => car.structureId),
      )
      this.#grid = new ColliderGrid(this.#colliders, (collider) =>
        moving.has(collider.structureId),
      )
    }
    return this.#grid
  }

  #adopt(next: { seedStr: string; seed: number; theme: null; structures: readonly never[]; buildings: readonly never[]; props: readonly never[]; structuresById: Map<any, any>; structuresByDefinition: Map<any, any>; environment: Map<any, any>; environmentKinds: readonly never[]; colliders: never[]; spawn: Readonly<{ x: 0; z: 0 }>; enemySpawnCandidates: readonly never[]; chestSpots: readonly never[]; keyLocations: readonly never[]; keyLocationsById: Map<any, any>; occupancy: Iterable<number> | null; layout: null }) {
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
    this.#spawnManager = new SpawnManager({
      colliders: this.#colliders,
      spawn: this.#spawn,
      enemySpawnCandidates: this.#enemySpawnCandidates,
      chestSpots: this.#chestSpots,
      keyLocations: this.#keyLocations,
      halfExtent: this.#layout?.halfExtent,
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

  #removeColliders(colliders: any) {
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
