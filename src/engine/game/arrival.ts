import { useEffect, useRef } from "react"
import { GAME_STATES, type GameState } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import type { HudUpdate } from "@/shared/types/hud"
import type { Settings } from "@/shared/types/settings"
import { DROP_SEEN } from "@/engine/game/run-flow"
import { useDropMusic } from "@/engine/game/use-drop-music"

/**
 * The arrival of a run: the owner's track plays over it, and seen once, it
 * may be skipped from the next run on.
 */
export const useArrival = (game: Game | null, live: HudUpdate | null, state: GameState, audio: Settings["audio"]) => {
  const drop = live?.drop ?? null
  // Seen once: from the next run on it may be skipped.
  const wasArriving = useRef(false)

  useEffect(() => {
    if (wasArriving.current && !drop) localStorage.setItem(DROP_SEEN, "1")

    wasArriving.current = drop !== null
  }, [drop])

  useDropMusic(game, drop, audio, state === GAME_STATES.PAUSED)
}
