/*
 * The aim of a grenade: a dotted flight and a ring on the ground where it
 * will burst, as wide as the blast.
 */
import * as THREE from 'three'

import type { ArcPoint } from '../systems/combat/grenade-arc.ts'

const DOTS = 40
const COLOUR = 0xffd23f

export class GrenadeArcView {
  readonly group = new THREE.Group()
  readonly #dots: THREE.InstancedMesh
  readonly #ring: THREE.Mesh
  readonly #disc: THREE.Mesh
  readonly #matrix = new THREE.Matrix4()

  constructor() {
    const material = (opacity: number) =>
      new THREE.MeshBasicMaterial({
        color: COLOUR,
        transparent: true,
        opacity,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      })
    this.#dots = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.07, 0.07, 0.07),
      material(0.9),
      DOTS,
    )
    this.#dots.frustumCulled = false
    this.#ring = new THREE.Mesh(
      new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2),
      material(0.9),
    )
    this.#disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.93, 48).rotateX(-Math.PI / 2),
      material(0.18),
    )
    this.group.add(this.#dots, this.#ring, this.#disc)
    this.group.visible = false
  }

  show(points: readonly ArcPoint[], radius: number) {
    const count = Math.min(DOTS, points.length - 1)
    for (let i = 0; i < count; i++) {
      // Starting a little way out: close to the eye the dots are blocks.
      const share = 0.15 + (0.85 * (i + 1)) / count
      const at = points[Math.round(share * (points.length - 1))]!
      this.#matrix.setPosition(at.x, at.y, at.z)
      this.#dots.setMatrixAt(i, this.#matrix)
    }
    this.#dots.count = count
    this.#dots.instanceMatrix.needsUpdate = true
    const end = points.at(-1)!
    for (const mesh of [this.#ring, this.#disc]) {
      mesh.position.set(end.x, end.y + 0.06, end.z)
      mesh.scale.set(radius, 1, radius)
    }
    this.group.visible = true
  }

  hide() {
    this.group.visible = false
  }

  dispose() {
    this.group.removeFromParent()
    for (const mesh of [this.#dots, this.#ring, this.#disc]) {
      mesh.geometry.dispose()
      ;(mesh.material as THREE.Material).dispose()
    }
  }
}
