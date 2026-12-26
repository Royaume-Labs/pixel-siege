/*
 * Draws a voxel model in fewer calls: the cubes of one group become one mesh.
 * Groups keep their names and transforms, so clips still move them.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function mergeStatic(
  root: THREE.Object3D,
  clips: readonly THREE.AnimationClip[],
): THREE.BufferGeometry[] {
  const animated = new Set(
    clips.flatMap((clip) =>
      clip.tracks.map(
        (track) => THREE.PropertyBinding.parseTrackName(track.name).nodeName,
      ),
    ),
  )
  const merged: THREE.BufferGeometry[] = []
  const groups: THREE.Object3D[] = []
  root.traverse((node) => groups.push(node))
  for (const group of groups) {
    const byMaterial = new Map<THREE.Material, THREE.Mesh[]>()
    for (const child of group.children) {
      if (
        !(child instanceof THREE.Mesh) ||
        child instanceof THREE.SkinnedMesh ||
        child.children.length > 0 ||
        Array.isArray(child.material) ||
        animated.has(child.name) ||
        animated.has(child.uuid)
      ) {
        continue
      }
      const list = byMaterial.get(child.material) ?? []
      list.push(child)
      byMaterial.set(child.material, list)
    }
    for (const [material, meshes] of byMaterial) {
      if (meshes.length < 2) continue
      const parts = meshes.map((mesh) => {
        mesh.updateMatrix()
        return mesh.geometry.clone().applyMatrix4(mesh.matrix)
      })
      const geometry = mergeGeometries(parts)
      for (const part of parts) part.dispose()
      if (!geometry) continue
      merged.push(geometry)
      const mesh = new THREE.Mesh(geometry, material)
      mesh.name = `${group.name}-merged`
      mesh.castShadow = meshes[0]!.castShadow
      mesh.receiveShadow = meshes[0]!.receiveShadow
      group.add(mesh)
      group.remove(...meshes)
    }
  }
  return merged
}
