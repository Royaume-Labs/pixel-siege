/*
 * Temporary shapes for what has no model yet: the enemy orbs. Read-only over
 * the objects it is given.
 */
import * as THREE from 'three'

export interface PlaceholderSource {
  orbs: readonly { x: number; y: number; z: number }[]
}

const ORB_COLOUR = 0x9dff5e

export class PlaceholderView {
  readonly group = new THREE.Group()
  #box = new THREE.BoxGeometry(1, 1, 1)
  #material = new THREE.MeshBasicMaterial({ color: ORB_COLOUR })
  #shapes = new Map<string, THREE.Object3D>()
  #seen = new Set<string>()
  constructor() {
    this.group.name = 'placeholders'
  }

  update({ orbs }: PlaceholderSource) {
    this.#seen.clear()
    orbs.forEach((orb, index) => {
      this.#shape(`orb-${index}`).position.set(orb.x, orb.y, orb.z)
    })
    for (const [key, shape] of this.#shapes) {
      if (this.#seen.has(key)) continue
      this.group.remove(shape)
      this.#shapes.delete(key)
    }
  }

  dispose() {
    this.group.removeFromParent()
    this.group.clear()
    this.#shapes.clear()
    this.#box.dispose()
    this.#material.dispose()
  }

  #shape(key: string) {
    this.#seen.add(key)
    let shape = this.#shapes.get(key)
    if (!shape) {
      shape = new THREE.Mesh(this.#box, this.#material)
      shape.scale.setScalar(0.3)
      this.#shapes.set(key, shape)
      this.group.add(shape)
    }
    return shape
  }
}
