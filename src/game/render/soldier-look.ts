import type * as THREE from 'three'

import { isMeshShown, type SoldierLook } from '../data/soldier-cosmetics.ts'

/** Show the meshes of a soldier that its look keeps. */
export function applySoldierLook(root: THREE.Object3D, look: SoldierLook) {
  root.traverse((node) => {
    if ((node as THREE.Mesh).isMesh) node.visible = isMeshShown(node.name, look)
  })
}
