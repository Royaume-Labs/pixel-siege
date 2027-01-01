import type * as THREE from "three"
import type { LampLight, Shared } from "@/game/render/royaume/surface"
import type { MapTextures } from "@/game/render/royaume/textures"

/** What each part of the map is built with. */
export interface Context {
  root: THREE.Group
  shared: Shared
  textures: MapTextures
  lamps: LampLight
  /** How far the kingdom is freed, 0 to 1: the banners and the sky read it. */
  liberated: { value: number }
  /** Runs at every frame with the elapsed time and the eye. */
  onFrame: ((time: number, eye: THREE.Vector3) => void)[]
}
