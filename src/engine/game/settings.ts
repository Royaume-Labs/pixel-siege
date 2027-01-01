import { useEffect } from "react"
import { useFullscreen } from "@/engine/game/use-fullscreen"
import { GAME_STATES, type GameState } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import type { Settings } from "@/shared/types/settings"
import type { useTouchScreen } from "@/engine/game/use-touch-screen"

/**
 * The settings and the screen reach the game: the fingers, the upright screen
 * the run waits under, the settings themselves and the full screen; and the
 * mouse given back to a menu over the run.
 */
export const useGameSettings = (game: Game | null, settings: Settings, screen: ReturnType<typeof useTouchScreen>, state: GameState) => {
  useEffect(() => {
    if (game) game.input.setTouch(screen.touch)
  }, [game, screen.touch])

  // An upright screen is covered: the run waits under it.
  useEffect(() => {
    if (screen.portrait && state === GAME_STATES.PLAYING) game!.pause()
  }, [game, state, screen.portrait])

  useEffect(() => {
    // A disposed game answers nothing: the page may still hold one for a render.
    if (game && !game.disposed) game.applySettings(settings, window.devicePixelRatio)
  }, [game, settings])

  useFullscreen(settings.display.fullscreen)

  // A menu over the run needs the mouse back.
  useEffect(() => {
    if (state === GAME_STATES.PAUSED || state === GAME_STATES.MODS || state === GAME_STATES.END) {
      game!.input.exitPointerLock()
    }
  }, [game, state])
}
