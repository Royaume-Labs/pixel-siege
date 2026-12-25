/*
 * The wall vision: every enemy glows through whatever stands in front of it.
 */
import * as THREE from 'three'

const CAPACITY = 256
/** `[height share, width share, thickness share]` of each part, feet up. */
const PARTS = [
  [0.18, 0.55, 0.3],
  [0.55, 0.85, 0.45],
  [0.86, 0.5, 0.45],
] as const
/** Share of the height each part covers. */
const SPANS = [0.38, 0.36, 0.26]

export interface Glowing {
  position: { x: number; y: number; z: number }
  height: number
  yaw: number
  alive: boolean
}

export class VisionView {
  readonly mesh: THREE.InstancedMesh
  #dummy = new THREE.Object3D()

  constructor() {
    this.mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({
        color: 0xff5a2a,
        fog: false,
        transparent: true,
        opacity: 0.55,
        depthTest: false,
        depthWrite: false,
      }),
      CAPACITY * PARTS.length,
    )
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 999
    this.mesh.visible = false
  }

  /** @param enemies Those to outline, `null` while the vision is off. */
  update(enemies: readonly Glowing[] | null) {
    this.mesh.visible = enemies !== null
    if (!enemies) return
    let count = 0
    const { position, rotation, scale } = this.#dummy
    for (const enemy of enemies) {
      if (!enemy.alive || count >= CAPACITY * PARTS.length) continue
      const { x, y, z } = enemy.position
      for (const [index, [at, width, depth]] of PARTS.entries()) {
        // The smallest ones still have to be seen from afar.
        const size = Math.max(1, enemy.height * 0.6)
        position.set(x, y + enemy.height * at, z)
        rotation.set(0, enemy.yaw, 0)
        scale.set(size * width, enemy.height * SPANS[index], size * depth)
        this.#dummy.updateMatrix()
        this.mesh.setMatrixAt(count++, this.#dummy.matrix)
      }
    }
    this.mesh.count = count
    this.mesh.instanceMatrix.needsUpdate = true
  }

  dispose() {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    ;(this.mesh.material as THREE.Material).dispose()
    this.mesh.dispose()
  }
}
