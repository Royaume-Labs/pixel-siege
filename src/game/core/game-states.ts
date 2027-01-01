/*
 * The states of the game and the ways between them (`core/transitions.ts`):
 * a transition runs only from its source state, so a stale callback of the
 * interface cannot jump to an invalid one.
 */
import { CORE_EVENTS, GAME_STATES, type GameState } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import { TRANSITIONS } from "@/game/core/transitions"

export type TransitionName = keyof typeof TRANSITIONS

/** The game was disposed: nothing goes on it any more. */
export const assertAlive = (game: Game) => {
  if (game.disposed) {
    throw new Error("Cannot use a disposed game")
  }
}

/** Refuses the way `name` from any state but the one it starts at. */
export const assertTransition = (game: Game, name: TransitionName) => {
  assertAlive(game)

  if (game.state !== TRANSITIONS[name].from) {
    throw new Error(`Invalid game state transition: cannot ${name} from state "${game.state}"`)
  }
}

/** Goes the way `name` says. */
export const transition = (game: Game, name: TransitionName) => {
  assertTransition(game, name)
  enterState(game, TRANSITIONS[name].to)
}

/** Enters a state without checking where the game comes from; the keys of the run answer only in the playing state. */
export const enterState = (game: Game, state: GameState) => {
  const previousState = game.state
  game.state = state
  game.input.setActive(state === GAME_STATES.PLAYING)
  game.events.emit(CORE_EVENTS.GAME_STATE_CHANGED, { state, previousState })
}
