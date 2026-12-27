/* What the settings of the player change in the game. */
import type { Settings } from '@/shared/types/settings'
import { PLAYER_VIEWS } from '@/game/entities/player/player-state'
import type { Game } from '@/game/core/game'

/** Highest pixel ratio of each quality. */
const QUALITY_PIXEL_RATIO = { high: 1.5, medium: 1, low: 0.6 }

/** `devicePixelRatio` is the one of the screen, capped by the quality. */
export function applySettings(game: Game, { controls, display, audio }: Readonly<Settings>, devicePixelRatio = 1) {
  const viewChanged = display.view !== game.display.view
  game.display = display
  game.audio?.setMix(audio)
  game.menuMusicOff = audio.menuMuted
  game.input.setControls?.(controls)
  game.loop.maxFps = display.maxFps
  game.renderer?.setQuality(Math.min(devicePixelRatio, QUALITY_PIXEL_RATIO[display.quality]), display.quality !== 'low')
  applyDisplay(game)
  if (viewChanged) applyView(game)
}

/** The same settings, on the views and the player of a new run. */
export function applyRunSettings(game: Game) {
  applyDisplay(game)
  applyView(game)
}

function applyDisplay({ cameraController, views, display }: Game) {
  if (views.enemies) views.enemies.gore.bloody = display.blood
  if (!cameraController) return

  cameraController.fov = display.fov
  cameraController.shakeScale = display.screenShake / 100
  cameraController.headBob = display.headBob
}

function applyView({ player, display }: Game) {
  if (!player) return

  if ((player.view === PLAYER_VIEWS.FIRST_PERSON) !== (display.view === 'first')) {
    player.toggleView()
  }
}
