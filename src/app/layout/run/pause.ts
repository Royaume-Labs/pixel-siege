import { useEffect, useRef, useState } from "react"
import { GAME_STATES, type GameState } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import type { RunInProgress } from "@/types/profile"
import type { useRunFlow } from "@/engine/game/run-flow"

/** A pause of the game, counted so that the one the player left waiting is told from the next. */
export interface Pause {
  count: number
  /** Whether its menu stands. */
  open: boolean
}

/** What the pause of a run needs of the page. */
export interface PauseParts {
  game: Game | null
  state: GameState
  /** The save the player holds: a run still waiting at its pause goes on when its menu closes. */
  run: RunInProgress | null
  flow: ReturnType<typeof useRunFlow>
}

/**
 * Each pause of the game opens its menu; when its menu closes on the run
 * still waiting there, the run goes on, on another screen it waits.
 */
export const usePauseMenu = ({ game, state, run, flow }: PauseParts) => {
  const [pause, setPause] = useState<Pause>({ count: 0, open: false })
  /** The pause whose menu closed on another screen of the shell: the run waits there until it is taken up again. */
  const [left, setLeft] = useState<Pause["count"] | null>(null)
  const was = useRef<GameState>(state)
  /** The pause its menu was opened for: one closes on a resume only once its menu stood. */
  const openedFor = useRef(0)
  const pausedAt = useRef("")
  /** Whether Escape is down, and whether the mouse waits for its release. */
  const escape = useRef({ down: false, lockAfter: false })

  // Each pause of the game opens its menu, where the player stands.
  useEffect(() => {
    if (state === GAME_STATES.PAUSED && was.current !== GAME_STATES.PAUSED) {
      const count = pause.count + 1
      openedFor.current = count
      pausedAt.current = window.location.pathname
      setPause({ count, open: true })
    }
    was.current = state
    // The pause of the moment alone is looked for; the menu is this effect's own.
  }, [state])

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key === "Escape") escape.current.down = true
    }
    const up = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      escape.current.down = false
      if (!escape.current.lockAfter) return
      escape.current.lockAfter = false
      game?.input.requestPointerLock()
    }
    window.addEventListener("keydown", down, true)
    window.addEventListener("keyup", up, true)

    return () => {
      window.removeEventListener("keydown", down, true)
      window.removeEventListener("keyup", up, true)
    }
  }, [game])

  // The menu of the pause closed: on the run still waiting there the run goes on; on another screen it waits.
  useEffect(() => {
    // Not before its menu stood: the pause that begins opens it, it does not close on it.
    if (pause.open || pause.count !== openedFor.current || state !== GAME_STATES.PAUSED || !game) return
    // The menu navigates after it closes: the address is read once its handler is over.
    const away = window.location.pathname !== pausedAt.current
    setLeft(away ? pause.count : null)
    if (away || !run) return

    flow.resume(!escape.current.down)
  }, [pause, state, run, game, flow])

  return { pause, setPause, left }
}

export type PauseMenuState = ReturnType<typeof usePauseMenu>
