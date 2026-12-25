import { DEFAULT_DELTA_TIME, MAX_DELTA_TIME } from './constants.ts'

const MILLISECONDS_PER_SECOND = 1000

/** What the loop drives every frame. */
export interface LoopTarget {
  update(dt: number): void
  render(): void
}

/** Overrides of the browser timers, used by tests. */
export interface LoopTimers {
  requestFrame?: (callback: (timestamp: number) => void) => number
  cancelFrame?: (frameId: number) => void
  now?: () => number
}

/**
 * Animation loop driven by `requestAnimationFrame`.
 *
 * It owns frame timing and nothing else: every frame it calls
 * `game.update(dt)` with a clamped delta then `game.render()`. The loop never
 * reads the game state; the game decides what to update.
 */
export class GameLoop {
  declare frameId: number | null
  declare lastTime: number | null
  declare running: boolean
  /** Frames per second, 0 for no limit. */
  declare maxFps: number
  /** Smoothed frames per second really drawn. */
  declare fps: number
  /** Smoothed duration of a frame, in seconds. */
  declare frameTime: number
  /** Timestamp from which a capped loop draws its next frame. */
  declare dueTime: number
  declare now: () => number
  declare cancelFrame: (frameId: number) => void
  declare requestFrame: (callback: (timestamp: number) => void) => number
  declare game: LoopTarget
  /**
   * @param timers Optional overrides used by tests.
   */
  constructor(
    game: LoopTarget,
    { requestFrame, cancelFrame, now }: LoopTimers = {},
  ) {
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
      requestFrame ??
      ((callback: FrameRequestCallback) =>
        globalThis.requestAnimationFrame(callback))
    this.cancelFrame =
      cancelFrame ??
      ((frameId: number) => globalThis.cancelAnimationFrame(frameId))
    this.now = now ?? (() => globalThis.performance.now())
    this.maxFps = 0
    this.fps = 0
    this.frameTime = 0
    this.dueTime = 0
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
   */
  frame = (timestamp: number) => {
    if (!this.running) return

    this.frameId = null
    if (this.maxFps > 0 && !this.#isDue(timestamp)) {
      this.frameId = this.requestFrame(this.frame)
      return
    }
    const dt = this.#computeDelta(timestamp)
    this.game.update(dt)
    if (!this.running) return

    this.game.render()
    if (!this.running || this.frameId !== null) return

    this.frameId = this.requestFrame(this.frame)
  }

  /**
   * Whether a capped loop draws on this display frame. The schedule advances by
   * the capped interval rather than from the last frame drawn, so the average
   * rate matches the cap on any screen: 120 on a 144 Hz one, not 72.
   */
  #isDue(timestamp: number) {
    const interval = MILLISECONDS_PER_SECOND / this.maxFps
    // Half a millisecond of slack keeps a 60 cap on a 60 Hz screen.
    if (timestamp < this.dueTime - 0.5) return false
    // A late frame does not earn a burst of catch-up frames.
    this.dueTime = Math.max(this.dueTime, timestamp - interval) + interval
    return true
  }

  #computeDelta(timestamp: number) {
    let dt = (timestamp - this.lastTime!) / MILLISECONDS_PER_SECOND
    if (dt > 0) {
      // Averaging durations, not rates, keeps uneven frames from inflating it.
      this.frameTime = this.frameTime ? this.frameTime * 0.9 + dt * 0.1 : dt
      this.fps = 1 / this.frameTime
    }
    if (Number.isFinite(timestamp)) {
      this.lastTime = timestamp
    }

    // Legacy `frame()` behaviour: non-positive or invalid deltas fall back to
    // a default frame, then every delta is clamped to MAX_DELTA_TIME.
    if (!(dt > 0)) dt = DEFAULT_DELTA_TIME
    return Math.min(dt, MAX_DELTA_TIME)
  }
}
