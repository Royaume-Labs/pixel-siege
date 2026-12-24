/*
 * Temporary shapes for what has no model yet: enemies, their orbs, pickups and
 * chests. Delete this file (and its one use in `Game`) once the models exist.
 * Read-only over the objects it is given.
 */
import * as THREE from 'three'

interface Point {
  x: number
  y: number
  z: number
}

export interface PlaceholderSource {
  enemies: readonly {
    id: number
    alive: boolean
    position: Point
    yaw: number
    radius: number
    height: number
    definition: { col: number; eye: number }
  }[]
  orbs: readonly Point[]
  pickups: readonly (Point & { id: number; kind: string })[]
  chests: readonly {
    id: number
    x: number
    z: number
    container: { state: string }
  }[]
}

const PICKUP_COLOURS: Record<string, number> = {
  health: 0x5bf08a,
  apple: 0xff5a5a,
  ammo: 0xffd447,
  shield: 0x7df9ff,
}
const ORB_COLOUR = 0x9dff5e
const CHEST_COLOUR = 0xc8913a
const OPENED_CHEST_COLOUR = 0x5a4a30

export class PlaceholderView {
  readonly group = new THREE.Group()
  #box = new THREE.BoxGeometry(1, 1, 1)
  #materials = new Map<number, THREE.MeshBasicMaterial>()
  #shapes = new Map<string, THREE.Object3D>()
  #seen = new Set<string>()
  #heightAt: (x: number, z: number) => number

  constructor(heightAt: (x: number, z: number) => number) {
    this.#heightAt = heightAt
    this.group.name = 'placeholders'
  }

  update({ enemies, orbs, pickups, chests }: PlaceholderSource) {
    this.#seen.clear()
    for (const enemy of enemies) {
      if (!enemy.alive) continue
      const { position, radius, height, definition } = enemy
      const shape = this.#shape(`enemy-${enemy.id}`, () => {
        const body = this.#mesh(definition.col, radius * 2, height, radius * 2)
        body.position.y = height / 2
        // The eye shows where the enemy looks (-Z).
        const eye = this.#mesh(definition.eye, radius, height * 0.1, 0.1)
        eye.position.set(0, height * 0.75, -radius)
        return new THREE.Group().add(body, eye)
      })
      shape.position.set(position.x, position.y, position.z)
      shape.rotation.y = enemy.yaw
    }
    orbs.forEach((orb, index) => {
      this.#shape(`orb-${index}`, () =>
        this.#mesh(ORB_COLOUR, 0.3, 0.3, 0.3),
      ).position.set(orb.x, orb.y, orb.z)
    })
    for (const pickup of pickups) {
      this.#shape(`pickup-${pickup.id}`, () =>
        this.#mesh(PICKUP_COLOURS[pickup.kind] ?? 0xffffff, 0.4, 0.4, 0.4),
      ).position.set(pickup.x, pickup.y, pickup.z)
    }
    for (const chest of chests) {
      const shape = this.#shape(`chest-${chest.id}`, () =>
        this.#mesh(CHEST_COLOUR, 1.1, 0.8, 0.8),
      ) as THREE.Mesh
      shape.position.set(
        chest.x,
        this.#heightAt(chest.x, chest.z) + 0.4,
        chest.z,
      )
      if (chest.container.state !== 'closed')
        shape.material = this.#material(OPENED_CHEST_COLOUR)
    }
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
    for (const material of this.#materials.values()) material.dispose()
    this.#materials.clear()
  }

  #shape(key: string, create: () => THREE.Object3D) {
    this.#seen.add(key)
    let shape = this.#shapes.get(key)
    if (!shape) {
      shape = create()
      this.#shapes.set(key, shape)
      this.group.add(shape)
    }
    return shape
  }

  #mesh(colour: number, width: number, height: number, depth: number) {
    const mesh = new THREE.Mesh(this.#box, this.#material(colour))
    mesh.scale.set(width, height, depth)
    return mesh
  }

  #material(colour: number) {
    let material = this.#materials.get(colour)
    if (!material) {
      material = new THREE.MeshBasicMaterial({ color: colour })
      this.#materials.set(colour, material)
    }
    return material
  }
}
