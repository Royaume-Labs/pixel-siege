/*
 * What the first-person view draws over the world: the arms, their sleeves,
 * the weapon in hand and its grenade. Its depth is squeezed into a sliver of
 * the depth buffer, so neither a wall nor a body covers it; it still hides
 * its own back and what is drawn behind it.
 */
import * as THREE from "three"

/** Share of the depth buffer kept for what the player holds. */
const HELD_DEPTH = 0.05

export const drawOnTop = (object: THREE.Object3D) => {
  object.traverse((child) => {
    // A weapon is taken in hand again and again: once is enough.
    if (!(child instanceof THREE.Mesh) || child.userData.onTop) return

    child.userData.onTop = true
    // A skin may already move with each frame.
    const before = child.onBeforeRender
    child.onBeforeRender = (...frame) => {
      before.apply(child, frame)
      frame[0].getContext().depthRange(0, HELD_DEPTH)
    }
    child.onAfterRender = (renderer) => renderer.getContext().depthRange(0, 1)
  })
}
