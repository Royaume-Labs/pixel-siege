import * as THREE from "three"
import type { GltfResource } from "@/game/render/model-loader"
import { createCrateStage, type CrateStage } from "@/game/render/crate-opening"

/**
 * Test helper for the room of a crate: what a crate of the owner looks like to
 * the room, and the ways to drive a stage frame by frame. Never imported by
 * application code.
 */

/** The lid shut, and open, as the clips of the crates turn it. */
export const CLOSED = [0, 0, 0, 1]
export const OPEN = [0.636, 0, 0, 0.772]
/** The pose of the shop: the crate faces the camera a fifth of a turn aside. */
export const FACING = Math.PI - Math.PI / 5

/** What a crate of the owner looks like to the room: a `lid` hinged at its back over a `body`, its clips, a plate of glow or none. */
export const loadedCrate = (glow = false, clips: string[] = ["opening", "open", "idle"]) => {
  const turn = (name: string, keys: number[], values: number[]) =>
    new THREE.AnimationClip(name, keys[1]!, [new THREE.QuaternionKeyframeTrack("lid.quaternion", keys, values)])
  const breathe = new THREE.AnimationClip("idle", 2.4, [new THREE.VectorKeyframeTrack("body.scale", [0, 1.2, 2.4], [1, 1, 1, 1.2, 1.2, 1.2, 1, 1, 1])])
  const opening = turn("opening", [0, 0.9], [...CLOSED, ...OPEN])
  const held = turn("open", [0, 0.1], [...OPEN, ...OPEN])
  const animations = [opening, held, breathe].filter((clip) => clips.includes(clip.name))

  const map = new THREE.Texture()
  const solid = new THREE.MeshStandardMaterial({ map })
  const shine = new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 3 })
  const lid = new THREE.Group()
  const body = new THREE.Group()
  const scene = new THREE.Group()
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.02, 0.9), shine)
  lid.name = "lid"
  lid.position.set(0, 0.078, 0.5)
  body.name = "body"
  plate.name = "glow"
  body.add(new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.71, 1.07).translate(0, -0.255, 0), solid))
  lid.add(new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.52, 1.07).translate(0, 0.282, -0.5), solid))
  scene.add(lid, body)
  if (glow) lid.add(plate)
  return { scene, animations }
}

/** One turn of the event loop: the model has come and the room has taken it. */
export const loaded = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

/** Drives a stage for `seconds`, a frame at a time at sixty a second. */
export const run = (stage: CrateStage, seconds: number) => {
  for (let frame = 0; frame < Math.round(seconds * 60); frame++) stage.tick(1 / 60)
}

export const node = <T extends THREE.Object3D>(stage: CrateStage, name: string) => stage.scene.getObjectByName(name) as T

/** A room of the kingdom crate showing `gltf`, its model come and its frame set. */
export const roomOf = async (gltf: GltfResource, aspect = 16 / 9) => {
  const stage = createCrateStage("kingdom", () => Promise.resolve(gltf))
  stage.frame(aspect)
  await loaded()
  return stage
}
