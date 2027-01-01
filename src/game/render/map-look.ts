/*
 * What a map that stands puts on the renderer and on the camera: its fog on
 * the scene, the film it was drawn with (the tone mapping, its exposure, the
 * shadows and the bloom), and the far plane of the camera. The overview of a
 * map is seen from above, whole and without fog.
 */
import * as THREE from "three"

import type { Game } from "@/game/core/game"
import type { MapView } from "@/game/render/map-view"
import type { Renderer } from "@/game/render/renderer"

/** The fog of the map on the scene, and its film; asked between two runs, when nothing is drawn. */
export const wearMapLook = (renderer: Renderer, view: MapView) => {
  if (!renderer.fog || !renderer.webgl) return

  const { fog, webgl } = renderer
  fog.color.copy(view.fog.color)
  fog.density = view.fog.density
  webgl.toneMapping = THREE.ACESFilmicToneMapping
  webgl.toneMappingExposure = view.exposure
  if (webgl.shadowMap) {
    webgl.shadowMap.enabled = true
    webgl.shadowMap.type = THREE.PCFShadowMap
  }
  // The look the map was drawn with: a light bloom and as many samples as the quality asks.
  renderer.post = true
}

/** The camera sees as far as the relief of the map; from above, the whole of it and no fog. Returns whether it is the overview. */
export const aimMapCamera = (game: Game, view: MapView, camera: THREE.PerspectiveCamera) => {
  camera.far = Math.max(camera.far, view.far)
  camera.updateProjectionMatrix()
  if (!game.overview) return false

  // Seen from above: the whole map, and no fog to hide it.
  const half = game.world.halfExtent
  camera.position.set(0, half * 1.9, half * 1.25)
  camera.lookAt(0, 0, half * 0.1)
  camera.far = half * 6
  camera.updateProjectionMatrix()
  if (game.renderer) game.renderer.fog.density = 0

  return true
}
