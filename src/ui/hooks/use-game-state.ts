import { useCallback, useSyncExternalStore } from 'react'
import { CORE_EVENTS, GAME_STATES } from '../../game/core/constants.ts'

type GameState = (typeof GAME_STATES)[keyof typeof GAME_STATES]

/** The part of the game this hook reads. */
export interface GameStateSource {
  state: GameState
  events: { on(name: string, listener: () => void): () => void }
}

/** The state of the game machine (`menu`, `playing`, `paused`…). */
export function useGameState(game: GameStateSource | null) {
  const subscribe = useCallback(
    (notify: () => void) =>
      game?.events.on(CORE_EVENTS.GAME_STATE_CHANGED, notify) ?? (() => {}),
    [game],
  )

  return useSyncExternalStore(subscribe, () => game?.state ?? GAME_STATES.MENU)
}
