/* What the settings of the player change in the game. */
import { PLAYER_VIEWS } from "@/game/entities/player/player-state"
import { QUALITY } from "@/game/render/quality"
import type { QualityTier } from "@/game/render/gpu-tier"
import type { Settings } from "@/shared/types/settings"
import type { Game } from "@/game/core/game"

/** The tier the game draws at: the player's word, or what their machine bears. */
export const qualityTier = (game: Game, chosen: Settings["display"]["quality"]): QualityTier => {
  return chosen === "auto" ? game.gpu.tier : chosen
}

/** `devicePixelRatio` is the one of the screen; the quality caps it, and the frames may scale it. */
export const applySettings = (game: Game, { controls, display, audio }: Readonly<Settings>, devicePixelRatio = 1) => {
  const viewChanged = display.view !== game.display.view
  game.display = display
  game.audio?.setMix(audio)
  game.menuMusicOff = audio.menuMuted
  game.input.setControls?.(controls)
  game.loop.maxFps = display.maxFps
  // The resolution follows the frames only where nobody capped them: a cap makes them long on purpose.
  const quality = QUALITY[qualityTier(game, display.quality)]
  game.quality = quality

  if (game.renderer) {
    game.renderer.adaptive = display.quality === "auto" && display.maxFps === 0
    game.renderer.setQuality(quality, devicePixelRatio)
  }

  // The views of a run under way follow at once; those of a new run read the quality as they are built.
  game.views.setQuality(quality)

  applyDisplay(game)
  if (viewChanged) applyView(game)
}

/** The same settings, on the views and the player of a new run. */
export const applyRunSettings = (game: Game) => {
  applyDisplay(game)
  applyView(game)
}

const applyDisplay = ({ cameraController, views, display }: Game) => {
  if (views.enemies) views.enemies.gore.bloody = display.blood
  if (!cameraController) return

  cameraController.fov = display.fov
  cameraController.shakeScale = display.screenShake / 100
  cameraController.headBob = display.headBob
}

const applyView = ({ player, display }: Game) => {
  if (!player) return

  if ((player.view === PLAYER_VIEWS.FIRST_PERSON) !== (display.view === "first")) {
    player.toggleView()
  }
}
