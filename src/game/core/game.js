import { CORE_EVENTS, GAME_STATES } from './constants.js'
import { EventBus } from './event-bus.js'
import { GameLoop } from './game-loop.js'

/**
 * State machine transitions of the game. Each transition method only runs
 * from its source state, so a stale UI callback cannot jump to an invalid
 * state.
 */
const TRANSITIONS = Object.freeze({
  startRun: Object.freeze({
    from: GAME_STATES.MENU,
    to: GAME_STATES.PLAYING,
  }),
  pause: Object.freeze({
    from: GAME_STATES.PLAYING,
    to: GAME_STATES.PAUSED,
  }),
  resume: Object.freeze({
    from: GAME_STATES.PAUSED,
    to: GAME_STATES.PLAYING,
  }),
  openMods: Object.freeze({
    from: GAME_STATES.PLAYING,
    to: GAME_STATES.MODS,
  }),
  closeMods: Object.freeze({
    from: GAME_STATES.MODS,
    to: GAME_STATES.PLAYING,
  }),
  endRun: Object.freeze({
    from: GAME_STATES.PLAYING,
    to: GAME_STATES.END,
  }),
  returnToMenu: Object.freeze({
    from: GAME_STATES.END,
    to: GAME_STATES.MENU,
  }),
})

/**
 * Game orchestrator and state machine.
 *
 * This is the only core file allowed to wire the other game layers. At this
 * stage it only owns the lifecycle, the event bus, the loop and the state
 * machine; gameplay systems are attached by later tasks.
 */
export class Game {
  /**
   * @param {object} [dependencies] Optional overrides used by tests.
   * @param {EventBus} [dependencies.eventBus]
   * @param {{ start: () => void, stop: () => void }} [dependencies.loop]
   */
  constructor({ eventBus, loop } = {}) {
    this.events = eventBus ?? new EventBus()
    this.loop = loop ?? new GameLoop(this)
    this.state = GAME_STATES.MENU
    this.time = 0
    this.disposed = false
  }

  /**
   * Start the animation loop. Rendering and updates run from the loop
   * callbacks; the state decides which updates are active.
   */
  start() {
    this.#assertNotDisposed()
    this.loop.start()
  }

  /**
   * Stop the animation loop without releasing the game.
   */
  stop() {
    this.loop.stop()
  }

  /**
   * Stop the loop, release every listener and make the instance unusable.
   * Safe to call several times.
   */
  dispose() {
    if (this.disposed) return

    this.loop.stop()
    this.events.clear()
    this.disposed = true
  }

  /**
   * Advance the active gameplay by `dt` seconds. Nothing is updated outside
   * the playing state, so menus, pause and mod selection freeze gameplay
   * while rendering keeps running.
   *
   * @param {number} dt Clamped frame delta in seconds.
   */
  update(dt) {
    if (this.disposed || this.state !== GAME_STATES.PLAYING) return
    this.time += dt
  }

  /**
   * Render the current frame. The Three.js renderer is attached in a later
   * task; until then rendering is a no-op that still runs in every state.
   */
  render() {}

  /**
   * Start a run from the menu and reset the run clock.
   */
  startRun() {
    this.#assertTransition('startRun')
    this.time = 0
    this.#applyState(TRANSITIONS.startRun.to)
  }

  /**
   * Pause an active run.
   */
  pause() {
    this.#transition('pause')
  }

  /**
   * Resume a paused run.
   */
  resume() {
    this.#transition('resume')
  }

  /**
   * Open the mod picker at the end of a wave.
   */
  openMods() {
    this.#transition('openMods')
  }

  /**
   * Close the mod picker and return to the run.
   */
  closeMods() {
    this.#transition('closeMods')
  }

  /**
   * End the current run (victory or defeat).
   */
  endRun() {
    this.#transition('endRun')
  }

  /**
   * Leave the end screen and go back to the menu.
   */
  returnToMenu() {
    this.#transition('returnToMenu')
  }

  #transition(name) {
    this.#assertTransition(name)
    this.#applyState(TRANSITIONS[name].to)
  }

  #assertTransition(name) {
    this.#assertNotDisposed()
    if (this.state !== TRANSITIONS[name].from) {
      throw new Error(
        `Invalid game state transition: cannot ${name} from state "${this.state}"`,
      )
    }
  }

  #applyState(nextState) {
    const previousState = this.state
    this.state = nextState

    // Payload: { state, previousState } — read-only for listeners.
    this.events.emit(CORE_EVENTS.GAME_STATE_CHANGED, {
      state: nextState,
      previousState,
    })
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed game')
    }
  }
}
