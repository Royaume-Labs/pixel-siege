import { useCallback, useEffect, useRef } from "react"
import { GAME_STATES, type GameState } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import type { useRunFlow } from "@/engine/game/run-flow"

/*
 * The pause of the run as the game asks it. The game pauses itself when the
 * pointer is lost or on Escape, unless the second chance stands
 * (`run/run-events.ts`): the interface shows its pause then, and freezes and
 * unfreezes the run through the port. Nothing of a screen of pause stands
 * here: the interface's alone does.
 */

export interface PauseFlowParts {
  game: Game | null
  state: GameState
  flow: ReturnType<typeof useRunFlow>
}

export const usePauseFlow = ({ game, state, flow }: PauseFlowParts) => {
  /** Who opens the pause: the interface, once it listens. */
  const opener = useRef<(() => void) | null>(null)
  const was = useRef<GameState>(state)
  /** The interface froze the run itself: the game pausing then asks for nothing. */
  const held = useRef(false)

  // Escape while the run plays without its mouse pauses it as the game does when the pointer is lost: the pause is asked then.
  useEffect(() => {
    if (!game) return undefined

    const down = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.repeat || event.defaultPrevented) return
      if (game.state === GAME_STATES.PLAYING && !game.chances.offer && !game.input.pointerLocked) game.pause()
    }
    document.addEventListener("keydown", down)

    return () => document.removeEventListener("keydown", down)
  }, [game])

  // The game paused itself: the pause is asked of the interface.
  useEffect(() => {
    const before = was.current
    was.current = state
    if (state === GAME_STATES.PAUSED && before === GAME_STATES.PLAYING && !held.current) opener.current?.()
  }, [state])

  /** The interface listens for the pause the game asks; what is given back ends it. */
  const listen = useCallback((open: () => void) => {
    opener.current = open

    return () => {
      if (opener.current === open) opener.current = null
    }
  }, [])

  /** Freezes the run under the pause, or lets it go on and asks the mouse back. */
  const setPaused = useCallback((paused: boolean) => {
    held.current = paused
    if (paused) {
      if (game?.state === GAME_STATES.PLAYING) game.pause()
    } else if (game?.state === GAME_STATES.PAUSED) {
      flow.resume(true)
    }
  }, [game, flow])

  /** Buys the second wind on offer, or gives the chance up: the game's own ways. */
  const secondChance = useCallback((accept: boolean) => {
    if (accept) void game?.chances.accept()
    else game?.chances.decline()
  }, [game])

  return { listen, setPaused, secondChance }
}

export type PauseFlow = ReturnType<typeof usePauseFlow>
