import { useCallback, useSyncExternalStore } from 'react'
import { CORE_EVENTS, GAME_STATES } from '../../game/core/constants.ts'

/** The state of the game machine (`menu`, `playing`, `paused`…). */
export function useGameState(game) {
  const subscribe = useCallback(
    (notify) =>
      game?.events.on(CORE_EVENTS.GAME_STATE_CHANGED, notify) ?? (() => {}),
    [game],
  )

  return useSyncExternalStore(subscribe, () => game?.state ?? GAME_STATES.MENU)
}
