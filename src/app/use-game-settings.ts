import { useEffect } from "react"
import { useFullscreen } from "@/app/use-fullscreen"
import { GAME_STATES, type GameState } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import type { Settings } from "@/shared/types/settings"
import { useInterfaceSounds } from "@/ui/hooks/use-interface-sounds"
import type { useTouchScreen } from "@/ui/hooks/use-touch-screen"

/**
 * The settings and the screen reach the game: the fingers, the upright screen
 * the run waits under, the settings themselves, the full screen and the sounds
 * of the interface; and the mouse given back to a menu over the run.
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
  useInterfaceSounds(game)

  // A menu over the run needs the mouse back.
  useEffect(() => {
    if (state === GAME_STATES.PAUSED || state === GAME_STATES.MODS || state === GAME_STATES.END) {
      game!.input.exitPointerLock()
    }
  }, [game, state])
}
