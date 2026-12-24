import { INPUT_ACTIONS } from '../input/input-bindings.ts'
import { PLAYER_EVENTS } from '../../entities/player/player-state.ts'
import type { EventEmitter } from '../../core/event-bus.ts'
import type { Player } from '../../entities/player/player.ts'
import type { World } from '../../world/world.ts'
import type { InputSystem } from '../input/input-system.ts'

export interface InteractionContext {
  player: Player
  world: World | null
  events: EventEmitter | null
}

export interface InteractionHandler {
  enabled?(context: InteractionContext): unknown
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

/**
 * Player interaction entry point.
 *
 * Future systems (chests, pickups, world objects) register a handler here
 * instead of modifying `PlayerMovementSystem`. On the `interact` input edge
 * (legacy `F`) the handlers are tried in registration order; the first one
 * that reports the interaction as handled consumes the press. No chest
 * opening, pickup collection or inventory logic lives in this system.
 *
 * Handler shape:
 * ```js
 * interaction.register('chest', {
 *   enabled: ({ player, world }) => true,
 *   interact: ({ player, world, events }) => true, // truthy = handled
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
      throw new TypeError(
        `Interaction "${id}" must expose an interact(context) function`,
      )
    }
    this.handlers.set(id, handler)
    return () => this.unregister(id)
  }

  /**
   * Remove a registered handler.
   *
   */
  unregister(id: string): boolean {
    return this.handlers.delete(id)
  }

  /**
   * Run one frame: on the `interact` edge, offer the interaction to the
   * registered handlers.
   *
   * @param _dt Unused, kept for the system contract.
   */
  update(_dt: number, player: Player): Interaction | null {
    if (this.disposed || !player || !player.alive) return null
    if (!this.input!.wasPressed(INPUT_ACTIONS.INTERACT)) return null
    return this.interact(player)
  }

  /**
   * Try every registered handler once for `player`. Emits `player-interacted`
   * with `{ player, interaction }` when a handler handles the press.
   *
   */
  interact(player: Player): Interaction | null {
    if (this.disposed || !player) return null
    const context = { player, world: this.world, events: this.events }

    for (const [id, handler] of this.handlers) {
      if (typeof handler.enabled === 'function' && !handler.enabled(context)) {
        continue
      }
      const result = handler.interact(context)
      if (!result) continue
      this.events?.emit(PLAYER_EVENTS.INTERACTED, {
        player,
        interaction: id,
      })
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
