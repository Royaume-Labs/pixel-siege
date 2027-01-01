/*
 * The sleeves of the first-person arms: stretched past the shoulder so that
 * they leave the screen, the drawn sleeve alone swinging by the eye.
 */
import * as THREE from "three"

/**
 * How far up each sleeve goes past the shoulder, in metres. Some clips hold a
 * shoulder in front of the eye: the sleeve has to leave the screen.
 */
export const SLEEVE_REACH = 0.55
/** The sleeve as delivered, which the draw of a weapon keeps: it swings by the eye. */
export const SLEEVE_END = 0.044
/** A reach no sleeve was ever given: the next frame stretches them all. */
export const UNSTRETCHED = -1

/** Move the shoulder end of the sleeves under the bone `name` off screen: the exported one, or the piece of the look. Safe to repeat. */
export const reachOffScreen = (arms: THREE.Object3D, name: string, reach = SLEEVE_REACH) => {
  for (const child of arms.getObjectByName(name)?.children ?? []) {
    // A piece of several materials is a group of one mesh each.
    for (const mesh of child instanceof THREE.Group ? child.children : [child]) {
      if (!(mesh instanceof THREE.Mesh)) continue

      const position = mesh.geometry.getAttribute("position")

      for (let i = 0; i < position.count; i++) {
        if (position.getY(i) > 0) position.setY(i, reach)
      }

      position.needsUpdate = true
      mesh.geometry.computeBoundingBox()
      mesh.geometry.computeBoundingSphere()
    }
  }
}
