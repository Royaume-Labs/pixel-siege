/*
 * The cue in the slit of a crate that waits: the glow the crate already has,
 * lit while its button is held, hovered or keyed, or while the pointer is over
 * the crate, and fading out after. It rises fast and fades slower, each frame a
 * share of the way left. Nothing new is drawn: the room only reads a level.
 */
import * as THREE from "three"

/** How strong the cue is over the light of the seam, how fast it rises and how it fades (a share of the way left, a second). */
export const CUE = { level: 2.4, rise: 6, fade: 2.5 }

/** What the cue points at: the canvas of the room and the crate that waits on it; `null` before the crate came and once the opening began, whose light is its own. */
export type CueRoom = {
  canvas?: HTMLElement
  model: THREE.Object3D
} | null

/** Reads the cue of a crate that waits, through the camera of its room. */
export function createCrateCue(camera: THREE.Camera, room: () => CueRoom) {
  /** Asked while the button is held, hovered or keyed. */
  let asked = false
  /** The pointer is over the crate. */
  let hovered = false
  let level = 0
  const ray = new THREE.Raycaster()
  const sight = new THREE.Vector2()

  /** The cue is asked while `on`. */
  const cue = (on: boolean) => {
    asked = on
  }

  /** The pointer over the canvas, in pixels of the page: over the crate, the cue; off it, or off the canvas, not. */
  const point = (clientX: number, clientY: number) => {
    const { canvas, model } = room() ?? {}
    const box = canvas?.getBoundingClientRect()

    hovered = false

    if (!model || !box?.width || !box.height) return

    sight.set(((clientX - box.left) / box.width) * 2 - 1, -((clientY - box.top) / box.height) * 2 + 1)
    ray.setFromCamera(sight, camera)
    hovered = ray.intersectObject(model, true).length > 0
  }

  /** The level of the cue this frame; nothing once the crate no longer waits. */
  const read = (dt: number, waiting: boolean) => {
    const wanted = waiting && (asked || hovered) ? CUE.level : 0

    level = waiting ? level + (wanted - level) * Math.min(1, dt * (wanted ? CUE.rise : CUE.fade)) : 0
    return level
  }

  return { cue, point, read }
}
