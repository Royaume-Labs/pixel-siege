import { CAPABILITY_KINDS } from '../../weapons/capability-registry.ts'
import { WEAPON_EVENTS } from '../../weapons/weapon-events.ts'
import type { CapabilityRegistry } from '../../weapons/capability-registry.ts'
import type { StatusApplication } from '../../weapons/types.ts'
import type { EventEmitter } from '../../core/event-bus.ts'
import type {
  StatusEffects,
  StatusState,
} from '../../components/status-effects.ts'

const EMPTY_LIST = Object.freeze([])

/** An actor that can carry status effects. */
export interface StatusHost {
  alive?: boolean
  statusEffects: StatusEffects
}

export interface StatusEffectSystemOptions {
  capabilities: CapabilityRegistry
  events?: EventEmitter | null
}

/**
 * Applies and ticks status effects on actors.
 *
 * Status capabilities are resolved from the SDK capability registry, so a new
 * status (wrapping, film, foam, slow, stun…) is added by registering a new
 * capability and referencing it from a weapon payload — never by editing this
 * system. The system keeps the set of hosts that carry an active effect and
 * ticks them each frame; expired effects are dropped and reported.
 */
export class StatusEffectSystem {
  declare disposed: boolean
  declare hosts: Set<StatusHost>
  declare events: EventEmitter | null
  declare capabilities: CapabilityRegistry | null

  constructor(
    {
      capabilities,
      events = null,
      // `capabilities` is required: the empty default only serves the check.
    }: StatusEffectSystemOptions = {} as StatusEffectSystemOptions,
  ) {
    if (!capabilities) {
      throw new TypeError('StatusEffectSystem requires a capability registry')
    }
    this.capabilities = capabilities
    this.events = events
    /** @type {Set<object>} */
    this.hosts = new Set()
    this.disposed = false
  }

  /**
   * Apply one application of a status capability to a target actor.
   *
   * @param target Actor exposing `statusEffects`.
   * @param statusId Registered status capability id (`bind`…).
   * @param config Status configuration from the payload.
   * @param [application] `{ buildup, source, weaponId }`.
   * @returns The effect state after the application.
   */
  apply(
    target: StatusHost,
    statusId: string,
    config: object = {},
    application: StatusApplication = {},
  ): StatusState | null {
    if (this.disposed) {
      throw new Error('Cannot apply a status on a disposed system')
    }
    if (!target || !target.statusEffects) {
      throw new TypeError('Status target must expose a statusEffects component')
    }
    if (target.alive === false) return null
    const capability = this.capabilities!.require(
      CAPABILITY_KINDS.STATUS,
      statusId,
    )
    const state = target.statusEffects.apply(
      statusId,
      capability,
      config,
      application,
    )
    this.hosts.add(target)
    this.events?.emit(WEAPON_EVENTS.STATUS_APPLIED, {
      target,
      statusId,
      state,
    })
    return state
  }

  /**
   * Remove a status from a target immediately.
   *
   */
  remove(target: StatusHost, statusId: string): boolean {
    if (!target?.statusEffects) return false
    const removed = target.statusEffects.remove(statusId)
    if (removed) {
      if (target.statusEffects.size === 0) this.hosts.delete(target)
      this.events?.emit(WEAPON_EVENTS.STATUS_REMOVED, { target, statusId })
    }
    return removed
  }

  /**
   * Tick every host effect and release dead or effect-free hosts.
   *
   */
  update(dt: number) {
    if (this.disposed) return
    for (const host of this.hosts) {
      if (host.alive === false) {
        host.statusEffects.clear()
        this.hosts.delete(host)
        continue
      }
      const removed = host.statusEffects.tick(dt)
      for (let i = 0; i < removed.length; i++) {
        const statusId = removed[i]
        this.events?.emit(WEAPON_EVENTS.STATUS_REMOVED, {
          target: host,
          statusId,
        })
      }
      if (host.statusEffects.size === 0) this.hosts.delete(host)
    }
  }

  reset() {
    for (const host of this.hosts) {
      host.statusEffects?.clear?.()
    }
    this.hosts.clear()
  }

  dispose() {
    if (this.disposed) return
    this.reset()
    this.capabilities = null
    this.events = null
    this.disposed = true
  }
}

export const STATUS_EMPTY = EMPTY_LIST
