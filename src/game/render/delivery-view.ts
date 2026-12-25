/*
 * Shows drone deliveries: the drone crossing over the drop spot, the crate
 * falling under its parachute, and the crate waiting on the ground.
 */
import * as THREE from 'three'
import { ORDERS } from '../data/vending.ts'
import type { Delivery } from '../systems/progression/supply-orders.ts'
import { ModelLoader } from './model-loader.ts'

const DRONE = '/assets/models/loot/strike-drone.glb'
const CRATE = '/assets/models/loot/chest-military-1.glb'

export interface DeliveryViewOptions {
  heightAt(x: number, z: number): number
  loader?: { load(url: string): Promise<{ scene: unknown }> }
}

interface Shown {
  drone: THREE.Object3D
  crate: THREE.Group
  chute: THREE.Mesh
  beacon: THREE.Mesh
}

export class DeliveryView {
  readonly group = new THREE.Group()
  #options: DeliveryViewOptions
  #models = new Map<string, THREE.Object3D>()
  #shown = new Map<number, Shown>()
  #chute = new THREE.SphereGeometry(1.5, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)
  #cloth = new THREE.MeshBasicMaterial({
    color: 0xe8e2cf,
    side: THREE.DoubleSide,
  })
  #beam = new THREE.CylinderGeometry(0.06, 0.06, 14, 6, 1, true)
  #light = new THREE.MeshBasicMaterial({
    color: 0x4de8ff,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  })

  constructor(options: DeliveryViewOptions) {
    this.#options = options
    void this.#load()
  }

  update(deliveries: readonly Delivery[]) {
    const seen = new Set<number>()
    for (const delivery of deliveries) {
      seen.add(delivery.id)
      this.#place(delivery, this.#of(delivery.id))
    }
    for (const [id, shown] of this.#shown) {
      if (seen.has(id)) continue
      this.#remove(shown)
      this.#shown.delete(id)
    }
  }

  dispose() {
    this.#shown.clear()
    this.group.removeFromParent()
    for (const resource of [
      this.#chute,
      this.#cloth,
      this.#beam,
      this.#light,
    ]) {
      resource.dispose()
    }
  }

  async #load() {
    const loader = this.#options.loader ?? new ModelLoader()
    for (const url of [DRONE, CRATE]) {
      try {
        const { scene } = await loader.load(url)
        this.#models.set(url, scene as THREE.Object3D)
      } catch (error) {
        console.error(`Delivery model "${url}" failed to load`, error)
      }
    }
  }

  #of(id: number) {
    let shown = this.#shown.get(id)
    if (shown) return shown
    const crate = new THREE.Group()
    const model = this.#models.get(CRATE)?.clone()
    if (model) crate.add(model)
    shown = {
      drone: this.#models.get(DRONE)?.clone() ?? new THREE.Group(),
      crate,
      chute: new THREE.Mesh(this.#chute, this.#cloth),
      beacon: new THREE.Mesh(this.#beam, this.#light),
    }
    this.group.add(shown.drone, shown.crate, shown.chute, shown.beacon)
    this.#shown.set(id, shown)
    return shown
  }

  #remove({ drone, crate, chute, beacon }: Shown) {
    this.group.remove(drone, crate, chute, beacon)
  }

  #place({ x, z, age }: Delivery, { drone, crate, chute, beacon }: Shown) {
    const { flightSeconds, fallSeconds, height, speed } = ORDERS
    const ground = this.#options.heightAt(x, z)
    // The drone flies straight, over the spot when it releases.
    const along = (age - flightSeconds) * speed
    drone.visible = along < flightSeconds * speed
    drone.position.set(x + along, ground + height, z)
    // Models face -Z.
    drone.rotation.y = -Math.PI / 2
    const share = Math.min(1, Math.max(0, (age - flightSeconds) / fallSeconds))
    const y = ground + (height - 1) * (1 - share)
    crate.visible = age >= flightSeconds
    crate.position.set(x, y, z)
    chute.visible = crate.visible && share < 1
    chute.position.set(x, y + 2.4, z)
    beacon.visible = share >= 1
    beacon.position.set(x, ground + 8, z)
  }
}
