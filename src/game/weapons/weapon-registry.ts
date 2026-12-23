import {
  CAPABILITY_KINDS,
  type CapabilityRegistry,
} from './capability-registry.ts'
import type {
  CapabilityDescriptor,
  CapabilityKind,
  WeaponDefinition,
} from './types.ts'
import { weaponDamage } from './weapon-modifiers.ts'
import { WeaponRuntime } from './weapon-runtime.ts'

/**
 * Registry and factory of weapon definitions.
 *
 * A weapon is registered once by its definition; runtime instances are
 * created from it through `createInstance()`. Registration validates that
 * every capability referenced by the definition exists in the capability
 * registry, so a broken definition fails at registration instead of at fire
 * time. There is no artificial ceiling on the number of registered weapons.
 */
export class WeaponRegistry {
  declare capabilities: CapabilityRegistry
  declare disposed: boolean
  declare definitions: Map<string, WeaponDefinition>
  constructor({ capabilities }: { capabilities?: CapabilityRegistry } = {}) {
    if (!capabilities) {
      throw new TypeError('WeaponRegistry requires a capability registry')
    }
    this.capabilities = capabilities
    this.definitions = new Map()
    this.disposed = false
  }

  /**
   * Register a weapon definition.
   *
   * @param {object} definition Result of `defineWeapon()`.
   * @returns {object} The registered definition.
   */
  register(definition: WeaponDefinition): WeaponDefinition {
    this.#assertNotDisposed()
    if (!definition || typeof definition !== 'object' || !definition.id) {
      throw new TypeError('WeaponRegistry.register requires a definition')
    }
    if (this.definitions.has(definition.id)) {
      throw new Error(`Weapon "${definition.id}" is already registered`)
    }

    this.#validateCapability(
      CAPABILITY_KINDS.TRIGGER,
      definition.trigger,
      `weapon "${definition.id}" trigger`,
    )
    this.#validateCapability(
      CAPABILITY_KINDS.DELIVERY,
      definition.delivery,
      `weapon "${definition.id}" delivery`,
    )
    for (const modifier of definition.modifiers ?? []) {
      this.#validateCapability(
        CAPABILITY_KINDS.MODIFIER,
        modifier,
        `weapon "${definition.id}" modifier`,
      )
    }
    for (const payload of definition.payload ?? []) {
      this.#validateCapability(
        CAPABILITY_KINDS.PAYLOAD,
        payload,
        `weapon "${definition.id}" payload`,
      )
    }

    this.definitions.set(definition.id, definition)
    return definition
  }

  /**
   * Remove a weapon definition.
   *
   * @param {string} id
   * @returns {boolean}
   */
  unregister(id: string): boolean {
    return this.definitions.delete(id)
  }

  /**
   * @param {string} id
   * @returns {boolean}
   */
  has(id: string): boolean {
    return this.definitions.has(id)
  }

  /**
   * @param {string} id
   * @returns {object|undefined}
   */
  get(id: string): WeaponDefinition | undefined {
    return this.definitions.get(id)
  }

  /**
   * @param {string} id
   * @returns {object}
   */
  require(id: string): WeaponDefinition {
    const definition = this.get(id)
    if (!definition) {
      throw new RangeError(`Weapon "${id}" is not registered`)
    }
    return definition
  }

  /**
   * Registered weapon identifiers, in registration order.
   *
   * @returns {string[]}
   */
  list(): string[] {
    return [...this.definitions.keys()]
  }

  /**
   * Create a runtime weapon instance from a registered definition.
   *
   * @param {string} id
   * @param {object} [options]
   * @param {number} [options.rarityIdx]
   * @param {number} [options.ammoFactor]
   * @param {readonly string[]} [options.mods]
   * @returns {WeaponRuntime}
   */
  createInstance(
    id: string,
    {
      rarityIdx = 0,
      ammoFactor = 1,
      mods = [],
    }: {
      rarityIdx?: number
      ammoFactor?: number
      mods?: readonly string[]
    } = {},
  ): WeaponRuntime {
    const definition = this.require(id)
    return new WeaponRuntime({
      definition,
      rarityIdx,
      ammoFactor,
      mods,
    })
  }

  /**
   * Damage of one shot for a runtime instance and the active mods.
   *
   * @param {WeaponRuntime} runtime
   * @param {readonly string[]} [mods]
   * @returns {number}
   */
  damageOf(runtime: WeaponRuntime, mods: readonly string[] = []): number {
    return weaponDamage(runtime, mods)
  }

  dispose() {
    if (this.disposed) return
    this.definitions.clear()
    // A disposed registry is never used again.
    this.capabilities = null!
    this.disposed = true
  }

  #validateCapability(
    kind: CapabilityKind,
    descriptor: CapabilityDescriptor,
    label: string,
  ) {
    if (!this.capabilities.has(kind, descriptor.type)) {
      throw new RangeError(
        `Unknown ${kind} capability "${descriptor.type}" referenced by ${label}`,
      )
    }
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed weapon registry')
    }
  }
}
