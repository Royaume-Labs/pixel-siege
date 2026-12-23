import * as THREE from 'three'
import { MODEL_BOUNDS } from '../world/scenario/sites.ts'
import type { Site, SiteItem } from '../world/scenario/types.ts'
import type { Model } from './environment-models.ts'

/*
 * The models of the sites of a map. A site loads its own only once the viewer
 * comes near, so that a map does not fetch hundreds of models at once.
 */

const NEAR = 180
const UP = new THREE.Vector3(0, 1, 0)
/** Flashes per second of a light bar, one side then the other. */
const FLASH_RATE = 3
/** Share of its height a levelled item keeps. */
const RUBBLE_HEIGHT = 0.1

interface Loaded {
  site: Site
  group: THREE.Group
}

export class SiteView {
  readonly group = new THREE.Group()
  private readonly sites: Loaded[]
  private readonly loaded = new Set<Loaded>()
  private readonly meshes: { mesh: THREE.InstancedMesh; items: SiteItem[] }[] =
    []
  private readonly levelled = new Set<SiteItem>()
  private readonly bars = new Map<SiteItem, THREE.Group>()
  private readonly bulb = new THREE.BoxGeometry(1, 1, 1)
  private readonly red = new THREE.MeshBasicMaterial({ color: 0xff3030 })
  private readonly blue = new THREE.MeshBasicMaterial({ color: 0x3070ff })
  private disposed = false
  private readonly load: (id: string) => Promise<Model>

  constructor(sites: readonly Site[], load: (id: string) => Promise<Model>) {
    this.load = load
    this.sites = sites.map((site) => ({ site, group: new THREE.Group() }))
    for (const { site, group } of this.sites) {
      group.visible = false
      this.group.add(group)
      this.lightBars(group, site.items)
    }
  }

  update(viewer: { x: number; z: number }, seconds: number): void {
    for (const entry of this.sites) {
      const { site, group } = entry
      group.visible = Math.hypot(site.x - viewer.x, site.z - viewer.z) < NEAR
      if (group.visible && !this.loaded.has(entry)) this.show(entry)
    }
    const phase = Math.floor(seconds * FLASH_RATE * 2) % 2 === 0
    this.red.visible = phase
    this.blue.visible = !phase
  }

  dispose(): void {
    this.disposed = true
    this.group.removeFromParent()
    for (const { mesh } of this.meshes) mesh.dispose()
    this.bulb.dispose()
    this.red.dispose()
    this.blue.dispose()
  }

  /** A blast flattens what stands within `radius`, loaded or not yet. */
  level(x: number, z: number, radius: number): void {
    for (const { site } of this.sites) {
      for (const item of site.items) {
        if (Math.hypot(item.x - x, item.z - z) > radius) continue
        this.levelled.add(item)
        this.bars.get(item)?.removeFromParent()
      }
    }
    for (const { mesh, items } of this.meshes) this.arrange(mesh, items)
  }

  private arrange(mesh: THREE.InstancedMesh, items: readonly SiteItem[]) {
    const matrix = new THREE.Matrix4()
    const position = new THREE.Vector3()
    const turn = new THREE.Quaternion()
    const scale = new THREE.Vector3()
    items.forEach((item, index) => {
      position.set(item.x, item.y, item.z)
      turn.setFromAxisAngle(UP, item.yaw)
      scale.set(1, this.levelled.has(item) ? RUBBLE_HEIGHT : 1, 1)
      mesh.setMatrixAt(index, matrix.compose(position, turn, scale))
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }

  /** One lit block over each half of the light bar of a flashing vehicle. */
  private lightBars(group: THREE.Group, items: readonly SiteItem[]) {
    for (const item of items) {
      if (!item.flash) continue
      const car = new THREE.Group()
      car.position.set(item.x, item.y, item.z)
      car.rotation.y = item.yaw
      for (const [x0, y0, z0, x1, y1, z1] of MODEL_BOUNDS[item.model].bars!) {
        const half = (x1 - x0) / 2
        for (const [material, x] of [
          [this.blue, x0 + half / 2],
          [this.red, x1 - half / 2],
        ] as const) {
          const light = new THREE.Mesh(this.bulb, material)
          light.scale.set(half + 0.02, y1 - y0 + 0.04, z1 - z0 + 0.04)
          light.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2)
          car.add(light)
        }
      }
      group.add(car)
      this.bars.set(item, car)
    }
  }

  private show(entry: Loaded) {
    this.loaded.add(entry)
    const byModel = new Map<string, SiteItem[]>()
    for (const item of entry.site.items) {
      const items = byModel.get(item.model)
      if (items) items.push(item)
      else byModel.set(item.model, [item])
    }
    for (const [id, items] of byModel) {
      this.load(id).then(
        (model) => {
          if (this.disposed) return
          const mesh = new THREE.InstancedMesh(
            model.geometry,
            model.material,
            items.length,
          )
          this.arrange(mesh, items)
          mesh.castShadow = mesh.receiveShadow = true
          this.meshes.push({ mesh, items })
          entry.group.add(mesh)
        },
        (error: unknown) => console.warn(error),
      )
    }
  }
}
