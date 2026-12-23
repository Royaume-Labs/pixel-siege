import { INPUT_ACTIONS } from '../input/input-bindings.ts'
import { PLAYER_EVENTS } from '../../entities/player/player-state.ts'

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
  declare world: any
  declare events: any
  declare input: any
  declare disposed: any
  declare handlers: any
  /**
   * @param {object} options
   * @param {import('../input/input-system.ts').InputSystem} options.input
   * @param {{ emit: (eventName: string, payload: unknown) => void }} [options.events]
   * @param {object} [options.world] World passed to the handlers.
   */
  constructor({ input, events = null, world = null }: { input: import('../input/input-system.ts').InputSystem; events?: { emit: (eventName: string, payload: unknown) => void }; world?: object } = {}) {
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
   * @param {string} id Unique handler identifier (`chest`, `pickup`…).
   * @param {{ enabled?: Function, interact: Function }} handler
   * @returns {() => boolean} Unregister function.
   */
  register(id: string, handler: { enabled?: Function; interact: Function }): () => boolean {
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
   * @param {string} id
   * @returns {boolean}
   */
  unregister(id: string): boolean {
    return this.handlers.delete(id)
  }

  /**
   * Run one frame: on the `interact` edge, offer the interaction to the
   * registered handlers.
   *
   * @param {number} _dt Unused, kept for the system contract.
   * @param {import('../../entities/player/player.ts').Player} player
   * @returns {{ id: string, result: unknown }|null}
   */
  update(_dt: number, player: import('../../entities/player/player.ts').Player): { id: string; result: unknown } | null {
    if (this.disposed || !player || !player.alive) return null
    if (!this.input.wasPressed(INPUT_ACTIONS.INTERACT)) return null
    return this.interact(player)
  }

  /**
   * Try every registered handler once for `player`. Emits `player-interacted`
   * with `{ player, interaction }` when a handler handles the press.
   *
   * @param {import('../../entities/player/player.ts').Player} player
   * @returns {{ id: string, result: unknown }|null}
   */
  interact(player: import('../../entities/player/player.ts').Player): { id: string; result: unknown } | null {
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
