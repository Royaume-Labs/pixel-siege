/*
 * Temporary shapes for what has no model yet: enemy orbs, pickups and chests. Delete this file (and its one use in `Game`) once the models exist.
 * Read-only over the objects it is given.
 */
import * as THREE from 'three'

interface Point {
  x: number
  y: number
  z: number
}

export interface PlaceholderSource {
  orbs: readonly Point[]
  pickups: readonly (Point & { id: number; kind: string })[]
  chests: readonly {
    id: number
    x: number
    z: number
    content: { type: string }
    container: {
      state: string
      definition: { slots: readonly Point[] }
    }
  }[]
}

const PICKUP_COLOURS: Record<string, number> = {
  health: 0x5bf08a,
  apple: 0xff5a5a,
  ammo: 0xffd447,
  shield: 0x7df9ff,
}
const CONTENT_COLOURS: Record<string, number> = {
  ...PICKUP_COLOURS,
  weapon: 0xd8d8e0,
  points: 0xffa13c,
  maxhp: 0xff6ad5,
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

  update({ orbs, pickups, chests }: PlaceholderSource) {
    this.#seen.clear()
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
      const floor = this.#heightAt(chest.x, chest.z)
      const { state, definition } = chest.container
      // An open chest is a shallow tray, so that its items stand out of it.
      const height = state === 'closed' ? 0.8 : 0.3
      shape.position.set(chest.x, floor + height / 2, chest.z)
      shape.scale.y = height
      if (state !== 'closed')
        shape.material = this.#material(OPENED_CHEST_COLOUR)
      if (state !== 'open') continue
      const [slot] = definition.slots
      this.#shape(`content-${chest.id}`, () =>
        this.#mesh(
          CONTENT_COLOURS[chest.content.type] ?? 0xffffff,
          0.35,
          0.25,
          0.35,
        ),
      ).position.set(chest.x + slot.x, floor + slot.y, chest.z + slot.z)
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
