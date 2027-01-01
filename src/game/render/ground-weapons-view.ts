/* The weapons lying near the player, drawn from their rigged models. */
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { armAssetId } from "@/game/data/kingdom-arms"
import { loadFailed, type LoadFailures } from "@/game/render/failed-load"
import type { ModelSource } from "@/game/render/model-factory"

/** Past this distance a weapon on the ground is not worth a draw call. */
const VIEW_DISTANCE = 50
const HOVER = 0.45
/** Ring of light that shows a weapon from afar. */
const RING = { inner: 0.45, outer: 0.6, lift: 0.04, color: 0xffd23f }
const SPIN_SPEED = 1.2
/** Rigged weapon files carry the arms that hold them. */
const ARMS = /^character-base-/

interface Lying {
  id: number
  runtime: { id: string }
  x: number
  y: number
  z: number
}

interface Shown {
  group: THREE.Group
}

export class GroundWeaponsView implements LoadFailures {
  readonly group = new THREE.Group()
  loadError: unknown = null
  private readonly shown = new Map<number, Shown>()
  private readonly modelFactory: ModelSource
  /** A weapon lies still: one mesh per material, shared by all its copies. */
  private readonly merged = new Map<string, Promise<THREE.Object3D>>()
  private readonly geometries: THREE.BufferGeometry[] = []
  private readonly ring = new THREE.RingGeometry(RING.inner, RING.outer, 16).rotateX(-Math.PI / 2)
  private readonly glow = new THREE.MeshBasicMaterial({ color: RING.color, transparent: true, opacity: 0.7 })
  private disposed = false
  private angle = 0

  constructor(modelFactory: ModelSource) {
    this.modelFactory = modelFactory
    this.group.name = "ground-weapons"
  }

  update(
    dt: number,
    items: readonly Lying[],
    around: {
      x: number
      z: number
    },
  ): void {
    this.angle += dt * SPIN_SPEED
    const near = new Set<number>()

    for (const item of items) {
      if (Math.hypot(item.x - around.x, item.z - around.z) > VIEW_DISTANCE) {
        continue
      }

      near.add(item.id)
      const shown = this.shown.get(item.id) ?? this.add(item)
      shown.group.rotation.y = this.angle
    }

    for (const [id, shown] of this.shown) {
      if (!near.has(id)) this.remove(id, shown)
    }
  }

  dispose(): void {
    this.disposed = true

    for (const [id, shown] of this.shown) this.remove(id, shown)

    for (const geometry of this.geometries) geometry.dispose()

    this.ring.dispose()
    this.glow.dispose()
    this.group.removeFromParent()
  }

  private add(item: Lying): Shown {
    const asset = armAssetId(item.runtime.id)
    const shown: Shown = { group: new THREE.Group() }
    shown.group.position.set(item.x, item.y + HOVER, item.z)
    this.shown.set(item.id, shown)
    this.group.add(shown.group)
    const ring = new THREE.Mesh(this.ring, this.glow)
    ring.position.y = RING.lift - HOVER
    shown.group.add(ring)
    // A weapon the kingdom does not model lies as its ring alone.
    if (asset) {
      this.model(asset)
        .then((object) => {
          if (this.shown.get(item.id) !== shown) return

          shown.group.add(object.clone())
        })
        .catch((error: unknown) => loadFailed(this, `the weapon ${item.runtime.id} lying`, error))
    }
    return shown
  }

  private model(assetId: string): Promise<THREE.Object3D> {
    let model = this.merged.get(assetId)

    if (!model) {
      model = this.modelFactory.create(assetId, { castShadow: true }).then((instance) => {
        const object = this.merge(centred(instance.object))
        instance.dispose()
        return object
      })
      this.merged.set(assetId, model)
    }

    return model
  }

  /** The visible meshes of `object`, baked into one per material. */
  private merge(object: THREE.Object3D): THREE.Object3D {
    object.updateMatrixWorld(true)
    const parts = new Map<THREE.Material, THREE.BufferGeometry[]>()
    object.traverseVisible((node) => {
      const mesh = node as THREE.Mesh

      if (!mesh.isMesh) return

      const material = mesh.material as THREE.Material
      const part = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
      const group = parts.get(material)
      if (group) group.push(part)
      else parts.set(material, [part])
    })
    const result = new THREE.Group()

    for (const [material, group] of parts) {
      const geometry = mergeGeometries(group)

      for (const part of group) part.dispose()

      if (!geometry) throw new Error("Unsupported weapon model")

      if (this.disposed) geometry.dispose()
      else this.geometries.push(geometry)
      const mesh = new THREE.Mesh(geometry, material)
      mesh.castShadow = true
      result.add(mesh)
    }

    return result
  }

  private remove(id: number, { group }: Shown): void {
    this.shown.delete(id)
    group.removeFromParent()
  }
}

/** Hide the arms and bring the bottom centre of the weapon to the origin. */
const centred = (object: THREE.Object3D): THREE.Object3D => {
  object.traverse((node) => {
    if (ARMS.test(node.name)) node.visible = false
  })
  object.updateMatrixWorld(true)
  const box = new THREE.Box3()
  object.traverseVisible((node) => {
    if ((node as THREE.Mesh).isMesh) box.expandByObject(node)
  })

  if (box.isEmpty()) return object

  const centre = box.getCenter(new THREE.Vector3())
  object.position.sub(new THREE.Vector3(centre.x, box.min.y, centre.z))
  return object
}
