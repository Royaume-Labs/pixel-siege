import type { Collider, ColliderData } from '../collision/collider.ts'
import {
  STRUCTURE_CATEGORIES,
  type StructureCategory,
} from '../world-constants.ts'
import {
  assertColliderObject,
  assertNonEmptyString,
  assertPlainObject,
  assertPositiveNumber,
  readAssetId,
  readConfigColliders,
  readDimensions,
  readFootprint,
  readPosition,
  readRecord,
  readRotation,
  type Dimensions,
  type Footprint,
  type Position,
} from './structure-config.ts'

const KNOWN_CATEGORIES = new Set<string>(Object.values(STRUCTURE_CATEGORIES))

/** Common constructor config of every structure. */
export interface StructureConfig {
  id: string
  definitionId: string
  definitionVersion?: string | null
  position: { x: number; y?: number; z: number }
  rotation?: number
  dimensions: Dimensions
  footprint?: Footprint | null
  metadata?: Readonly<Record<string, unknown>> | null
  assetId?: string | null
  colliders?: readonly Partial<ColliderData>[] | null
}

/** Sink kept in sync with the colliders of a structure (the `World`). */
export interface ColliderOwner {
  addCollider(collider: Collider): unknown
  removeCollider(collider: Collider): unknown
}

/** Shared runtime state of a structure. */
export interface StructureState {
  alive: boolean
  destroyed: boolean
  damageTaken: number
}

function readDefinitionVersion(value: unknown, label: string) {
  if (value === undefined || value === null) return null
  return assertNonEmptyString(value, label)
}

/**
 * Base class of every structure placed in the world: buildings and props
 * share it, and nothing building-specific or prop-specific belongs here.
 *
 * A structure owns its identity, transform, dimensions, footprint, read-only
 * metadata, optional visual asset id, owned colliders and its runtime state.
 * Mutations go through intent-level methods (`applyDamage`, `destroy`,
 * `addCollider`, `removeCollider`, `replaceColliders`) so external systems
 * never write the internal fields of an instance.
 *
 * `Structure` is abstract: instantiate `Building` or `Prop` instead.
 */
export class Structure {
  /** Category declared by each concrete subclass. */
  declare static category: StructureCategory

  #id: string
  #definitionId: string
  #definitionVersion: string | null
  #category: StructureCategory
  #position: Readonly<Position>
  #rotation: number
  #dimensions: Readonly<Dimensions>
  #footprint: Readonly<Footprint>
  #metadata: Readonly<Record<string, unknown>>
  #assetId: string | null
  #colliders: Collider[]
  #collidersView: readonly Collider[] | null = null
  #colliderOwner: ColliderOwner | null = null
  #alive = true
  #destroyed = false
  #disposed = false
  #damageTaken = 0

  /**
   * @param config Common structure config.
   * @param config.id Unique runtime instance id.
   * @param config.definitionId Id of the definition the instance was
   *   built from.
   * @param config.position World position.
   * @param config.rotation Rotation around the vertical axis, in radians.
   * @param config.footprint Ground footprint,
   *   defaults to the horizontal dimensions.
   * @param config.metadata Read-only metadata.
   * @param config.assetId Registered visual asset id, if any.
   * @param config.colliders Collider descriptors owned by the
   *   instance; they are cloned so instances never share a collider.
   */
  constructor(config: StructureConfig) {
    if (new.target === Structure) {
      throw new TypeError(
        'Structure is abstract; instantiate Building or Prop instead',
      )
    }
    const category = (new.target as typeof Structure).category
    if (!KNOWN_CATEGORIES.has(category)) {
      throw new TypeError(
        `${new.target.name} must declare a known static category`,
      )
    }
    assertPlainObject(config, `${new.target.name} config`)

    this.#category = category
    this.#id = assertNonEmptyString(config.id, `${new.target.name} id`)
    this.#definitionId = assertNonEmptyString(
      config.definitionId,
      `Structure "${this.#id}" definitionId`,
    )
    this.#definitionVersion = readDefinitionVersion(
      config.definitionVersion,
      `Structure "${this.#id}" definitionVersion`,
    )
    this.#position = readPosition(
      config.position,
      `Structure "${this.#id}" position`,
    )
    this.#rotation = readRotation(
      config.rotation,
      `Structure "${this.#id}" rotation`,
    )
    this.#dimensions = readDimensions(
      config.dimensions,
      `Structure "${this.#id}" dimensions`,
    )
    this.#footprint = readFootprint(
      config.footprint,
      `Structure "${this.#id}" footprint`,
      this.#dimensions,
    )
    this.#metadata = readRecord(
      config.metadata,
      `Structure "${this.#id}" metadata`,
    )
    this.#assetId = readAssetId(
      config.assetId,
      `Structure "${this.#id}" assetId`,
    )
    this.#colliders = readConfigColliders(
      config.colliders,
      `Structure "${this.#id}" colliders`,
    )
  }

  /** Unique runtime instance id. */
  get id() {
    return this.#id
  }

  /** Id of the definition the instance was built from. */
  get definitionId() {
    return this.#definitionId
  }

  /**
   * Version of the definition the instance was built from, or null when the
   * instance was not created from a registry definition.
   */
  get definitionVersion() {
    return this.#definitionVersion
  }

  /** Readable alias of `definitionId`. */
  get type() {
    return this.#definitionId
  }

  /** Structure category: `building` or `prop`. */
  get category() {
    return this.#category
  }

  /** World position of the instance, read-only. */
  get position() {
    return this.#position
  }

  /** Rotation around the vertical axis, in radians. */
  get rotation() {
    return this.#rotation
  }

  /** Dimensions of the instance, read-only. */
  get dimensions() {
    return this.#dimensions
  }

  /** Ground footprint of the instance, read-only. */
  get footprint() {
    return this.#footprint
  }

  /** Read-only metadata attached to the instance. */
  get metadata() {
    return this.#metadata
  }

  /** Registered visual asset id of the instance, or null. */
  get assetId() {
    return this.#assetId
  }

  /**
   * Read-only view of the colliders currently owned by the instance. Collider
   * ownership changes only through `addCollider`, `removeCollider` and
   * `replaceColliders`.
   */
  get colliders(): readonly Collider[] {
    if (this.#collidersView === null) {
      this.#collidersView = Object.freeze(this.#colliders.slice())
    }
    return this.#collidersView
  }

  /** Number of colliders owned by the instance. */
  get colliderCount() {
    return this.#colliders.length
  }

  /** Snapshot of the shared runtime state of the structure. */
  get state(): Readonly<StructureState> {
    return Object.freeze({
      alive: this.#alive,
      destroyed: this.#destroyed,
      damageTaken: this.#damageTaken,
    })
  }

  /** True until the structure is destroyed or disposed. */
  get isAlive() {
    return this.#alive
  }

  /** True once the structure has been destroyed. */
  get isDestroyed() {
    return this.#destroyed
  }

  /** True once the structure has been disposed. */
  get isDisposed() {
    return this.#disposed
  }

  /** Total damage the structure has received so far. */
  get damageTaken() {
    return this.#damageTaken
  }

  /**
   * Apply damage to the structure. The base implementation only records the
   * damage taken; subclasses override `consumeDamage` to consume integrity and
   * trigger destruction. No combat, drop or explosion rule is implemented
   * here: future gameplay systems decide what happens around the call.
   *
   * @param amount Positive finite damage amount.
   * @returns True when this call destroyed the structure.
   */
  applyDamage(amount: number): boolean {
    assertPositiveNumber(amount, 'Damage amount')
    this.#assertNotDisposed()
    if (this.#destroyed) return false

    this.#damageTaken += amount
    if (this.consumeDamage(amount)) {
      this.destroy()
      return true
    }
    return false
  }

  /**
   * Destruction hook. Subclasses override it to consume their own integrity;
   * the default implementation keeps the structure alive.
   *
   * @protected
   * @param _amount Already validated damage amount.
   * @returns True when the structure must be destroyed.
   */
  consumeDamage(_amount: number): boolean {
    return false
  }

  /**
   * Mark the structure as destroyed: every owned collider is deactivated
   * (`alive` and `solid` set to false) and dropped from the attached collider
   * owner (the world collection), then the owner is detached. Idempotent: a
   * destroyed structure is never destroyed twice.
   *
   * Destruction is not disposal: the instance stays owned by its world (a
   * ruin still holds its state) until it is removed or the world is
   * regenerated, but it no longer registers any collider anywhere.
   *
   * @returns True when the structure was alive and is now destroyed.
   */
  destroy(): boolean {
    this.#assertNotDisposed()
    if (this.#destroyed) return false
    this.#destroyed = true
    this.#alive = false
    this.#releaseColliders()
    return true
  }

  /**
   * Synchronise the owned colliders with the runtime state of the structure.
   * A destroyed structure deactivates its colliders; live colliders are left
   * untouched so per-collider state survives a refresh.
   *
   * @returns Number of colliders currently owned.
   */
  refreshColliders(): number {
    this.#assertNotDisposed()
    if (this.#destroyed) this.#deactivateColliders()
    return this.#colliders.length
  }

  /**
   * Deactivate every owned collider, drop it from the attached collider owner
   * (the world) and detach the owner. Used by `destroy()`: a destroyed
   * structure keeps its collider descriptors for inspection but no longer
   * owns a registered collider.
   */
  #releaseColliders() {
    for (const collider of this.#colliders) {
      collider.alive = false
      collider.solid = false
      if (this.#colliderOwner !== null) {
        this.#colliderOwner.removeCollider(collider)
      }
    }
    this.#colliderOwner = null
  }

  /**
   * Add a collider to the instance at runtime. Ownership of the collider
   * object is transferred to the structure; the attached collider owner (the
   * world) is notified so its flat collection stays in sync.
   *
   * @returns True when the collider was added.
   */
  addCollider(collider: Collider): boolean {
    this.#assertNotDisposed()
    this.#assertNotDestroyed('add colliders to')
    assertColliderObject(collider, 'Collider')
    if (this.#colliders.includes(collider)) return false

    this.#colliders.push(collider)
    this.#collidersView = null
    if (this.#colliderOwner !== null) {
      this.#colliderOwner.addCollider(collider)
    }
    return true
  }

  /**
   * Remove one owned collider. The collider is deactivated and dropped from
   * the attached collider owner's collection.
   *
   * @returns True when the collider belonged to the structure.
   */
  removeCollider(collider: Collider): boolean {
    this.#assertNotDisposed()
    if (collider === null || typeof collider !== 'object') return false
    const index = this.#colliders.indexOf(collider)
    if (index === -1) return false

    this.#colliders.splice(index, 1)
    this.#collidersView = null
    this.#releaseCollider(collider)
    return true
  }

  /**
   * Replace every owned collider with a new set, for dynamic physical changes
   * (a wall collapsing, a passage opening…). Removed colliders are deactivated
   * and dropped from the attached collider owner; added colliders are handed
   * to the owner. Ownership of the new collider objects is transferred to the
   * structure.
   *
   * @returns This structure, for chaining.
   */
  replaceColliders(colliders: Collider[]): Structure {
    this.#assertNotDisposed()
    this.#assertNotDestroyed('replace the colliders of')
    if (!Array.isArray(colliders)) {
      throw new TypeError('Replacement colliders must be an array')
    }
    const next: Collider[] = []
    const nextSet = new Set<Collider>()
    for (const [index, collider] of colliders.entries()) {
      assertColliderObject(collider, `Replacement collider #${index}`)
      if (nextSet.has(collider)) {
        throw new Error('Replacement colliders must not contain duplicates')
      }
      nextSet.add(collider)
      next.push(collider)
    }

    const previous = this.#colliders
    this.#colliders = next
    this.#collidersView = null

    for (const collider of previous) {
      if (!nextSet.has(collider)) this.#releaseCollider(collider)
    }
    if (this.#colliderOwner !== null) {
      for (const collider of next) {
        if (!previous.includes(collider)) {
          this.#colliderOwner.addCollider(collider)
        }
      }
    }
    return this
  }

  /**
   * Attach the collider owner (the `World` adopting this structure, or an
   * equivalent sink exposing `addCollider` and `removeCollider`). Every
   * collider currently owned by the structure is handed to the owner so a late
   * attachment keeps the flat collection in sync.
   *
   * @returns This structure, for chaining.
   */
  attachColliderOwner(owner: ColliderOwner): Structure {
    this.#assertNotDisposed()
    this.#assertNotDestroyed('attach a collider owner to')
    if (
      owner === null ||
      typeof owner !== 'object' ||
      typeof owner.addCollider !== 'function' ||
      typeof owner.removeCollider !== 'function'
    ) {
      throw new TypeError(
        'Collider owner must expose addCollider(collider) and removeCollider(collider)',
      )
    }
    if (this.#colliderOwner === owner) return this

    this.#colliderOwner = owner
    for (const collider of this.#colliders) {
      owner.addCollider(collider)
    }
    return this
  }

  /**
   * Detach the collider owner without touching its collection: the owner
   * (usually the world) stays responsible for the colliders it still holds.
   */
  detachColliderOwner() {
    this.#colliderOwner = null
  }

  /**
   * Release everything the structure owns: owned colliders are deactivated and
   * dropped, the collider owner is detached and the instance becomes inert.
   * Idempotent: disposing twice is safe and silent.
   */
  dispose() {
    if (this.#disposed) return
    this.#disposed = true
    this.#alive = false
    this.#deactivateColliders()
    this.#colliderOwner = null
    this.#colliders = []
    this.#collidersView = null
  }

  #deactivateColliders() {
    for (const collider of this.#colliders) {
      collider.alive = false
      collider.solid = false
    }
  }

  #releaseCollider(collider: Collider) {
    collider.alive = false
    collider.solid = false
    if (this.#colliderOwner !== null) {
      this.#colliderOwner.removeCollider(collider)
    }
  }

  #assertNotDisposed() {
    if (this.#disposed) {
      throw new Error('Cannot use a disposed structure')
    }
  }

  #assertNotDestroyed(action: string) {
    if (this.#destroyed) {
      throw new Error(`Cannot ${action} a destroyed structure`)
    }
  }
}
