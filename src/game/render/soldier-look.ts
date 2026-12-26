import type * as THREE from 'three'

import {
  isMeshShown,
  soldierPartOf,
  type SoldierLook,
} from '../data/soldier-cosmetics.ts'

/**
 * Show the meshes of a soldier that its look keeps. Only the removable parts
 * are touched: what a soldier carries on top keeps its own visibility.
 */
export function applySoldierLook(root: THREE.Object3D, look: SoldierLook) {
  root.traverse((node) => {
    if (!(node as THREE.Mesh).isMesh) return
    if (soldierPartOf(node.name)?.removable) {
      node.visible = isMeshShown(node.name, look)
    }
  })
}
