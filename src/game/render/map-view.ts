/*
 * What a map of the game draws, reached through its id by `map-views.ts`. A
 * view is made for a run, joins the scene once it stands, follows the eye at
 * each image, and is disposed of at the end of the run.
 */
import type * as THREE from "three"
import type { GltfResource } from "@/game/render/model-loader"

/** A shooting range a map holds: the lever within reach of the player, the targets it stands up, and the shots that drop them. Each player plays their own. */
export interface MapRange {
  canUse(x: number, z: number): boolean
  /** The lever: every target up and the score back to zero, or every target down. */
  toggle(): void
  readonly raised: boolean
  readonly score: number
  /** Drops the first standing target a ray meets before `reach`; returns its points, 0 for a miss. */
  shoot(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, reach: number): number
}

export interface MapView {
  readonly group: THREE.Object3D
  /** The fog of the map: the scene wears its colour and its density while the view stands. */
  readonly fog: THREE.FogExp2
  /** Metres to the far plane: the relief of a map reaches further than a camera goes by default. */
  readonly far: number
  /** The exposure of the film the map was drawn with. */
  readonly exposure: number
  /** Whether the view animates what moves in the map: the fixtures then leave their own clock alone. */
  readonly drawsFixtures: boolean
  /** The shooting range of the map, when it has one. */
  readonly range?: MapRange
  /** The eye moved: what it is near enough for is drawn, and the rest is released. */
  update(time: number, eye: THREE.Vector3): void
  /** How far the map is drawn, 1 for all of it: the fog thickens as it shortens. */
  setDrawDistance(scale: number): void
  /** Half side of the shadow map in pixels, 0 for none. */
  setShadows(size: number): void
  /** The kingdom is freed, `share` going from 0 to 1. */
  liberate(share: number): void
  dispose(): void
}

/** What the game hands a view to be made of. */
export interface MapViewSources {
  /** A model of a folder of the assets, as the manager of the game caches it: `royaume` a part of the map, `enemies` a zombie. */
  model(folder: "royaume" | "enemies", name: string): Promise<GltfResource>
  /** Half side of the shadow map the quality asks, in pixels; 0 for none. */
  shadows: number
}
