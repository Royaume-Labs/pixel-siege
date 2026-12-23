import { DEFAULT_DELTA_TIME, MAX_DELTA_TIME } from './constants.ts'

const MILLISECONDS_PER_SECOND = 1000

/**
 * Animation loop driven by `requestAnimationFrame`.
 *
 * It owns frame timing and nothing else: every frame it calls
 * `game.update(dt)` with a clamped delta then `game.render()`. The loop never
 * reads the game state; the game decides what to update.
 */
export class GameLoop {
  declare frameId: any
  declare lastTime: any
  declare running: any
  declare now: () => number
  declare cancelFrame: (frameId: number) => void
  declare requestFrame: (callback: (timestamp: number) => void) => number
  declare game: { update: (dt: number) => void; render: () => void }
  /**
   * @param {{ update: (dt: number) => void, render: () => void }} game
   * @param {object} [timers] Optional overrides used by tests.
   * @param {(callback: (timestamp: number) => void) => number} [timers.requestFrame]
   * @param {(frameId: number) => void} [timers.cancelFrame]
   * @param {() => number} [timers.now]
   */
  constructor(game: { update: (dt: number) => void; render: () => void }, { requestFrame, cancelFrame, now }: { requestFrame?: (callback: (timestamp: number) => void) => number; cancelFrame?: (frameId: number) => void; now?: () => number } = {}) {
    if (
      !game ||
      typeof game.update !== 'function' ||
      typeof game.render !== 'function'
    ) {
      throw new TypeError(
        'GameLoop requires a game with update(dt) and render() methods',
      )
    }

    this.game = game
    this.requestFrame =
      requestFrame ?? ((callback: FrameRequestCallback) => globalThis.requestAnimationFrame(callback))
    this.cancelFrame =
      cancelFrame ?? ((frameId: number) => globalThis.cancelAnimationFrame(frameId))
    this.now = now ?? (() => globalThis.performance.now())
    this.running = false
    this.frameId = null
    this.lastTime = null
  }

  /**
   * Start the loop. Calling it while the loop is already running does nothing,
   * so two animation loops can never run simultaneously.
   */
  start() {
    if (this.running) return

    this.running = true
    this.lastTime = this.now()
    this.frameId = this.requestFrame(this.frame)
  }

  /**
   * Stop the loop and cancel the pending animation frame.
   */
  stop() {
    if (!this.running) return

    this.running = false
    if (this.frameId !== null) {
      this.cancelFrame(this.frameId)
      this.frameId = null
    }
    this.lastTime = null
  }

  /**
   * Animation-frame callback. Bound once so it can be registered and
   * cancelled as the same function reference.
   *
   * @param {number} timestamp
   */
  frame = (timestamp: number) => {
    if (!this.running) return

    this.frameId = null
    const dt = this.#computeDelta(timestamp)
    this.game.update(dt)
    if (!this.running) return

    this.game.render()
    if (!this.running || this.frameId !== null) return

    this.frameId = this.requestFrame(this.frame)
  }

  #computeDelta(timestamp: unknown) {
    let dt = (timestamp - this.lastTime) / MILLISECONDS_PER_SECOND
    if (Number.isFinite(timestamp)) {
      this.lastTime = timestamp
    }

    // Legacy `frame()` behaviour: non-positive or invalid deltas fall back to
    // a default frame, then every delta is clamped to MAX_DELTA_TIME.
    if (!(dt > 0)) dt = DEFAULT_DELTA_TIME
    return Math.min(dt, MAX_DELTA_TIME)
  }
}
