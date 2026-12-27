import { GAME_STATES } from '@/game/core/constants'

/**
 * State machine transitions of the game. Each transition method only runs
 * from its source state, so a stale UI callback cannot jump to an invalid
 * state.
 */
export const TRANSITIONS = Object.freeze({
  startRun: Object.freeze({ from: GAME_STATES.MENU, to: GAME_STATES.PLAYING }),
  pause: Object.freeze({ from: GAME_STATES.PLAYING, to: GAME_STATES.PAUSED }),
  resume: Object.freeze({ from: GAME_STATES.PAUSED, to: GAME_STATES.PLAYING }),
  abandonRun: Object.freeze({ from: GAME_STATES.PAUSED, to: GAME_STATES.MENU }),
  openMods: Object.freeze({ from: GAME_STATES.PLAYING, to: GAME_STATES.MODS }),
  closeMods: Object.freeze({ from: GAME_STATES.MODS, to: GAME_STATES.PLAYING }),
  endRun: Object.freeze({ from: GAME_STATES.PLAYING, to: GAME_STATES.END }),
  openShop: Object.freeze({ from: GAME_STATES.PLAYING, to: GAME_STATES.SHOP }),
  closeShop: Object.freeze({ from: GAME_STATES.SHOP, to: GAME_STATES.PLAYING }),
  returnToMenu: Object.freeze({ from: GAME_STATES.END, to: GAME_STATES.MENU }),
})
