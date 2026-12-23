/**
 * Mutable state of one effect. The fields are those the built-in capabilities
 * expose; a capability defines which ones it fills.
 */
export interface StatusState {
  buildup?: number
  remaining?: number
  immobilized?: boolean
  strength?: number
}

/** Rules of one status, see `weapons/capabilities/status.ts`. */
export interface StatusCapability {
  create(config: object): StatusState
  apply(state: StatusState, config: object, application: object): unknown
  tick(state: StatusState, config: object, dt: number): unknown
  movementScale(state: StatusState, config: object): number
  active?(state: StatusState, config: object): boolean
}

export interface StatusEntry {
  capability: StatusCapability
  config: object
  state: StatusState
}

/**
 * Status-effect capability owned by an actor.
 *
 * The component stores active effects by identifier. Each effect is applied
 * through a registered status capability object (contract in
 * `weapons/capabilities/status.ts`), which owns the buildup, expiry and
 * movement-restriction rules. The component itself has no gameplay rule and
 * never imports the status registry: `StatusEffectSystem` ticks it every
 * frame and exposes the resulting `movementScale` to movement code.
 */
export class StatusEffects {
  declare removedScratch: string[]
  declare effects: Map<string, StatusEntry>
  constructor() {
    this.effects = new Map()
    this.removedScratch = []
  }

  /**
   * Apply one application of a status effect.
   *
   * @param id Status identifier (`bind`…).
   * @param capability Registered status capability.
   * @param config Status configuration from the weapon payload.
   * @param application Per-application values (`{ buildup, source, weaponId }`).
   * @returns The effect state after the application.
   */
  apply(
    id: string,
    capability: StatusCapability,
    config: object = {},
    application: object = {},
  ): StatusState {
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

  has(id: string): boolean {
    return this.effects.has(id)
  }

  /**
   * @returns Effect state or `null`.
   */
  get(id: string): StatusState | null {
    return this.effects.get(id)?.state ?? null
  }

  /**
   * Remove an effect immediately (escape condition, cleanse…).
   */
  remove(id: string): boolean {
    return this.effects.delete(id)
  }

  /**
   * Advance every active effect by `dt` seconds and drop expired ones.
   *
   * @returns Identifiers removed during this tick.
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
   */
  get immobilized(): boolean {
    return this.movementScale <= 0
  }

  get size(): number {
    return this.effects.size
  }

  clear() {
    this.effects.clear()
  }
}
