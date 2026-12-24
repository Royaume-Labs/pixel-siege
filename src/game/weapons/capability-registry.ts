/**
 * Capability registry of the weapon SDK.
 *
 * A weapon is a composition of capabilities, not a member of a closed enum.
 * Every capability belongs to a kind (`trigger`, `delivery`, `modifier`,
 * `payload`, `status`) and is registered under an identifier. Built-in
 * capabilities are registered at arsenal creation; a developer adds a new
 * behaviour by registering a new capability and referencing it from a weapon
 * definition, without editing the combat pipeline.
 *
 * There is no fixed ceiling on the number of capabilities or kinds' entries:
 * every kind is an open map. Safety limits are limited to contract validation
 * (the handler must expose the methods its kind requires).
 */

import type { CapabilityKind, CapabilityMap } from './types.ts'

export const CAPABILITY_KINDS = Object.freeze({
  TRIGGER: 'trigger',
  DELIVERY: 'delivery',
  MODIFIER: 'modifier',
  PAYLOAD: 'payload',
  STATUS: 'status',
})

const CONTRACTS = Object.freeze({
  [CAPABILITY_KINDS.TRIGGER]: ['fire'],
  [CAPABILITY_KINDS.DELIVERY]: ['execute'],
  [CAPABILITY_KINDS.MODIFIER]: ['apply'],
  [CAPABILITY_KINDS.PAYLOAD]: ['apply'],
  [CAPABILITY_KINDS.STATUS]: ['create', 'apply', 'tick', 'movementScale'],
})

function assertNonEmptyString(value: unknown, label: string) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError(`${label} must be a non-empty string`)
  }
}

/**
 * Registry of composable weapon capabilities.
 */
export class CapabilityRegistry {
  declare disposed: boolean
  declare kinds: Map<string, Map<string, object>>
  constructor() {
    this.kinds = new Map()
    for (const kind of Object.values(CAPABILITY_KINDS)) {
      this.kinds.set(kind, new Map())
    }
    this.disposed = false
  }

  /**
   * Register a capability of one kind.
   *
   * @param {string} kind One of `CAPABILITY_KINDS`.
   * @param {string} id Capability identifier referenced by weapon definitions.
   * @param {object} capability Object implementing the contract of `kind`.
   * @returns {() => boolean} Unregister function.
   */
  register(kind: string, id: string, capability: object): () => boolean {
    this.#assertNotDisposed()
    assertNonEmptyString(kind, 'Capability kind')
    assertNonEmptyString(id, 'Capability id')
    const bucket = this.kinds.get(kind)
    if (!bucket) {
      throw new RangeError(`Unknown capability kind: "${kind}"`)
    }
    if (!capability || typeof capability !== 'object') {
      throw new TypeError(
        `Capability "${kind}:${id}" must be an object exposing its contract`,
      )
    }
    const required = CONTRACTS[kind as CapabilityKind]
    for (const method of required) {
      if (
        typeof (capability as Record<string, unknown>)[method] !== 'function'
      ) {
        throw new TypeError(
          `Capability "${kind}:${id}" must expose a ${method}() function`,
        )
      }
    }
    if (bucket.has(id)) {
      throw new Error(`Capability "${kind}:${id}" is already registered`)
    }
    bucket.set(id, capability)
    return () => this.unregister(kind, id)
  }

  /**
   * Remove a capability.
   *
   * @param {string} kind
   * @param {string} id
   * @returns {boolean}
   */
  unregister(kind: string, id: string): boolean {
    const bucket = this.kinds.get(kind)
    if (!bucket) return false
    return bucket.delete(id)
  }

  /**
   * Whether a capability is registered.
   *
   * @param {string} kind
   * @param {string} id
   * @returns {boolean}
   */
  has(kind: string, id: string): boolean {
    return Boolean(this.kinds.get(kind)?.has(id))
  }

  /**
   * Read a registered capability, or `undefined`.
   *
   * @param {string} kind
   * @param {string} id
   * @returns {object|undefined}
   */
  get<K extends CapabilityKind>(
    kind: K,
    id: string,
  ): CapabilityMap[K] | undefined {
    // register() checked the contract of the kind.
    return this.kinds.get(kind)?.get(id) as CapabilityMap[K] | undefined
  }

  /**
   * Read a registered capability, throwing when it does not exist.
   *
   * @param {string} kind
   * @param {string} id
   * @returns {object}
   */
  require<K extends CapabilityKind>(kind: K, id: string): CapabilityMap[K] {
    const capability = this.get(kind, id)
    if (!capability) {
      throw new RangeError(`Capability "${kind}:${id}" is not registered`)
    }
    return capability
  }

  /**
   * Identifiers registered for a kind, in registration order.
   *
   * @param {string} kind
   * @returns {string[]}
   */
  list(kind: string): string[] {
    const bucket = this.kinds.get(kind)
    return bucket ? [...bucket.keys()] : []
  }

  /**
   * Release every capability. Idempotent.
   */
  dispose() {
    if (this.disposed) return
    for (const bucket of this.kinds.values()) bucket.clear()
    this.kinds.clear()
    this.disposed = true
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed capability registry')
    }
  }
}
