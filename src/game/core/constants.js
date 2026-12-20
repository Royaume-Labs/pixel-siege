/**
 * Maximum frame delta accepted by the game loop, in seconds (legacy clamp).
 */
export const MAX_DELTA_TIME = 0.05

/**
 * Fallback frame delta used when a frame timestamp does not advance
 * (legacy `if (!(dt > 0)) dt = 0.016`).
 */
export const DEFAULT_DELTA_TIME = 0.016

/**
 * Game state identifiers handled by the orchestrator.
 */
export const GAME_STATES = Object.freeze({
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  MODS: 'mods',
  END: 'end',
})

/**
 * Event names emitted by the core infrastructure.
 */
export const CORE_EVENTS = Object.freeze({
  GAME_STATE_CHANGED: 'game-state-changed',
})
