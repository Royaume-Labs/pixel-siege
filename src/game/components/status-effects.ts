/**
 * Status-effect capability owned by an actor.
 *
 * The component stores active effects by identifier. Each effect is applied
 * through a registered status capability object (contract in
 * `weapons/capabilities/status.js`), which owns the buildup, expiry and
 * movement-restriction rules. The component itself has no gameplay rule and
 * never imports the status registry: `StatusEffectSystem` ticks it every
 * frame and exposes the resulting `movementScale` to movement code.
 */
export class StatusEffects {
  declare removedScratch: any
  declare effects: any
  constructor() {
    /** @type {Map<string, { capability: object, config: object, state: object }>} */
    this.effects = new Map()
    this.removedScratch = []
  }

  /**
   * Apply one application of a status effect.
   *
   * @param {string} id Status identifier (`bind`…).
   * @param {object} capability Registered status capability.
   * @param {object} config Status configuration from the weapon payload.
   * @param {object} [application] Per-application values (`{ buildup, source, weaponId }`).
   * @returns {object} The effect state after the application.
   */
  apply(id: string, capability: object, config: object = {}, application: object = {}): object {
    let entry = this.effects.get(id)
    if (!entry) {
      entry = {
        capability,
        config,
        state: capability.create(config),
      }
      this.effects.set(id, entry)
    } else {
      entry.config = config
    }
    entry.capability.apply(entry.state, entry.config, application)
    return entry.state
  }

  /**
   * @param {string} id
   * @returns {boolean}
   */
  has(id: string): boolean {
    return this.effects.has(id)
  }

  /**
   * @param {string} id
   * @returns {object|null} Effect state or `null`.
   */
  get(id: string): object | null {
    return this.effects.get(id)?.state ?? null
  }

  /**
   * Remove an effect immediately (escape condition, cleanse…).
   *
   * @param {string} id
   * @returns {boolean}
   */
  remove(id: string): boolean {
    return this.effects.delete(id)
  }

  /**
   * Advance every active effect by `dt` seconds and drop expired ones.
   *
   * @param {number} dt
   * @returns {string[]} Identifiers removed during this tick.
   */
  tick(dt: number): string[] {
    const removed = this.removedScratch
    removed.length = 0
    for (const [id, entry] of this.effects) {
      const { capability, config, state } = entry
      capability.tick(state, config, dt)
      const active =
        typeof capability.active === 'function'
          ? capability.active(state, config)
          : true
      if (!active) {
        this.effects.delete(id)
        removed.push(id)
      }
    }
    return removed
  }

  /**
   * Combined movement multiplier in `[0, 1]` applied by active effects
   * (`1` when no effect restricts movement).
   *
   * @returns {number}
   */
  get movementScale(): number {
    let scale = 1
    for (const entry of this.effects.values()) {
      const value = entry.capability.movementScale(entry.state, entry.config)
      if (value < scale) scale = value
    }
    return scale
  }

  /**
   * Whether any active effect immobilizes the owner.
   *
   * @returns {boolean}
   */
  get immobilized(): boolean {
    return this.movementScale <= 0
  }

  /**
   * @returns {number}
   */
  get size(): number {
    return this.effects.size
  }

  clear() {
    this.effects.clear()
  }
}
