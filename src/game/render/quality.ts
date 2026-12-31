/*
 * What each tier of quality changes in the rendering. The tier is the one
 * the player chose, or the one read from their machine: everything here is
 * a share of the work, never a rule of the game.
 */
import { deepFreeze } from "@/shared/utils/deep-freeze"
import type { QualityTier } from "@/game/render/gpu-tier"

/** The animation of a zombie follows every `steps` frames past a distance. */
export interface ZombieAnimation {
  /** Metres under which the animation follows every frame. */
  near: number
  /** Metres from which the animation follows every `steps[2]` frames; between the two, every `steps[1]`. */
  far: number
  steps: readonly [number, number, number]
}

export interface Quality {
  /** Highest device pixel ratio drawn. */
  pixelRatio: number
  /** Half side of the shadow map in pixels, 0 for no shadow at all. */
  shadowMapSize: number
  /** Shortest time between two redraws of the sun shadows, in milliseconds. */
  shadowInterval: number
  /** Whether the zombies cast a shadow: the share of the shadow pass they make. */
  zombieShadows: boolean
  /** How far the kingdom is drawn, 1 for all of it. */
  drawDistance: number
  /** How often the animation of a zombie follows, by distance. */
  zombieAnimation: ZombieAnimation
  /** Whether the point lights of the shots and the stations stand in the scene: every light costs every pixel. */
  pointLights: boolean
}

export const QUALITY: Readonly<Record<QualityTier, Quality>> = deepFreeze({
  high: {
    pixelRatio: 1.5,
    shadowMapSize: 2048,
    shadowInterval: 1000 / 75,
    zombieShadows: true,
    drawDistance: 1,
    zombieAnimation: {
      near: 20,
      far: 90,
      steps: [1, 2, 4],
    },
    pointLights: true,
  },
  medium: {
    pixelRatio: 1,
    shadowMapSize: 1024,
    shadowInterval: 1000 / 30,
    zombieShadows: false,
    drawDistance: 0.6,
    zombieAnimation: {
      near: 15,
      far: 70,
      steps: [1, 2, 4],
    },
    pointLights: false,
  },
  low: {
    pixelRatio: 0.6,
    shadowMapSize: 0,
    shadowInterval: Infinity,
    zombieShadows: false,
    drawDistance: 0.4,
    zombieAnimation: {
      near: 10,
      far: 50,
      steps: [1, 2, 6],
    },
    pointLights: false,
  },
})
