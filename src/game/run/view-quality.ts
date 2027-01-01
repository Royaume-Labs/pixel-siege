/*
 * What the quality in play asks of the views of a run, and the warm-up that
 * builds the programs of a scene before its materials first show.
 */

import type { Game } from "@/game/core/game"
import type { EnemyView } from "@/game/render/enemy-view"
import type { Quality } from "@/game/render/quality"
import type { RunViews } from "@/game/run/run-views"

/** Whether what moves casts a shadow: a sky that goes by the hours redraws its shadows, a map that bakes them once draws none of what moves. */
export const movingShadows = (game: Game) => game.world.map?.sky.kind !== "fixed"

/** The quality the zombies follow: without their shadows where what moves casts none. */
export const zombieShadowsOf = (game: Game, quality: Quality): Quality =>
  quality.zombieShadows && !movingShadows(game) ? { ...quality, zombieShadows: false } : quality

/**
 * The quality in play, from the settings between two frames: each view does
 * what it asks of it. The arrival stands its own view; it is told here, as
 * the settings reach the run through us, and the map is told how far it is
 * drawn.
 */
export const tellQuality = (views: RunViews, game: Game, quality: Quality) => {
  views.shots?.setQuality(quality)
  views.remoteShots?.setQuality(quality)
  views.stations?.setQuality(quality)
  views.enemies?.setQuality(zombieShadowsOf(game, quality))
  views.world?.setDrawDistance(quality.drawDistance)
  views.world?.setShadows(quality.shadowMapSize)
  game.arrival.view?.setQuality(quality)
  views.warmUp()
}

/**
 * Builds the programs of the scene over the frames to come, so that none is
 * built when its material first shows. Nothing outside a run or without a
 * renderer. Fire and forget: a program it fails to build is built when drawn.
 */
export const warmUp = (game: Game, enemies: EnemyView | null) => {
  const { renderer, cameraManager } = game

  if (!renderer || !cameraManager || !enemies) return

  void renderer.webgl?.compileAsync?.(renderer.scene, cameraManager.camera)?.catch(() => {})
}
