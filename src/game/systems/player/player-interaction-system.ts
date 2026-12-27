import { INPUT_ACTIONS } from '@/game/systems/input/input-bindings'
import type { InputAction } from '@/game/systems/input/input-bindings'
import { PLAYER_EVENTS } from '@/game/entities/player/player-state'
import type { EventEmitter } from '@/game/core/event-bus'
import type { Player } from '@/game/entities/player/player'
import type { World } from '@/game/world/world'
import type { InputSystem } from '@/game/systems/input/input-system'

export interface InteractionContext {
  player: Player
  world: World | null
  events: EventEmitter | null
}

export interface InteractionHandler {
  enabled?(context: InteractionContext): unknown
  /** The key that opens it; `interact` by default. */
  action?: InputAction
  /** Truthy when the press was handled. */
  interact(context: InteractionContext): unknown
}

export interface Interaction {
  id: string
  result: unknown
}

export interface PlayerInteractionSystemOptions {
  input: InputSystem
  events?: EventEmitter | null
  world?: World | null
}

/** Keys offered during a frame, so each is given to its handlers once. */
const offered = new Set<string>()

const actionOf = (handler: InteractionHandler) => handler.action ?? INPUT_ACTIONS.INTERACT

/**
 * Offers a key to the handlers bound to it (chest, station, teammate to
 * revive), in order of registration: the first one that handles the press
 * keeps it.
 *
 * ```js
 * interaction.register('chest', {
 *   enabled: ({ player, world }) => true,
 *   interact: ({ player, world, events }) => true, // truthy = handled
 * })
 * interaction.register('station', {
 *   action: INPUT_ACTIONS.USE_STATION,
 *   interact: () => true,
 * })
 * ```
 */
export class PlayerInteractionSystem {
  declare world: World | null
  declare events: EventEmitter | null
  declare input: InputSystem | null
  declare disposed: boolean
  declare handlers: Map<string, InteractionHandler>
  /**
   * @param [options.world] World passed to the handlers.
   */
  constructor(
    {
      input,
      events = null,
      world = null,
      // `input` is required: the empty default only serves the check.
    }: PlayerInteractionSystemOptions = {} as PlayerInteractionSystemOptions,
  ) {
    if (!input) {
      throw new TypeError('PlayerInteractionSystem requires an input system')
    }

    this.input = input
    this.events = events
    this.world = world
    this.handlers = new Map()
    this.disposed = false
  }

  /**
   * Register an interaction handler. Later registrations are tried after
   * earlier ones.
   *
   * @param id Unique handler identifier (`chest`, `pickup`…).
   * @returns Unregister function.
   */
  register(id: string, handler: InteractionHandler): () => boolean {
    if (this.disposed) {
      throw new Error('Cannot register an interaction on a disposed system')
    }
    if (typeof id !== 'string' || id.length === 0) {
      throw new TypeError('Interaction id must be a non-empty string')
    }
    if (this.handlers.has(id)) {
      throw new Error(`Interaction "${id}" is already registered`)
    }
    if (!handler || typeof handler.interact !== 'function') {
      throw new TypeError(`Interaction "${id}" must expose an interact(context) function`)
    }

    this.handlers.set(id, handler)
    return () => this.unregister(id)
  }

  /**
   * Remove a registered handler.
   */
  unregister(id: string): boolean {
    return this.handlers.delete(id)
  }

  /**
   * Run one frame: on the press of a key, offer it to the handlers bound
   * to that key.
   *
   * @param _dt Unused, kept for the system contract.
   */
  update(_dt: number, player: Player): Interaction | null {
    if (this.disposed || !player || !player.alive) return null

    offered.clear()
    let handled: Interaction | null = null

    for (const handler of this.handlers.values()) {
      const action = actionOf(handler)

      if (offered.has(action) || !this.input!.wasPressed(action)) continue

      offered.add(action)
      handled = this.interact(player, action)

      if (handled) break
    }

    return handled
  }

  /**
   * Try the handlers bound to `action` once for `player` (`interact` alone
   * when it is not given). Emits `player-interacted` with
   * `{ player, interaction }` when a handler handles the press.
   */
  interact(player: Player, action: InputAction = INPUT_ACTIONS.INTERACT): Interaction | null {
    if (this.disposed || !player) return null

    const context = { player, world: this.world, events: this.events }

    for (const [id, handler] of this.handlers) {
      if (actionOf(handler) !== action) continue
      if (typeof handler.enabled === 'function' && !handler.enabled(context)) {
        continue
      }

      const result = handler.interact(context)

      if (!result) continue

      this.events?.emit(PLAYER_EVENTS.INTERACTED, { player, interaction: id })
      return { id, result }
    }

    return null
  }

  /**
   * Remove every handler and release references. Idempotent.
   */
  dispose() {
    if (this.disposed) return

    this.handlers.clear()
    this.input = null
    this.events = null
    this.world = null
    this.disposed = true
  }
}
