/* The weapons lying near the player, drawn from their rigged models. */
import * as THREE from 'three'
import { WEAPON_MODELS } from '../data/weapon-models.ts'
import type { ModelInstance, ModelSource } from './model-factory.ts'

/** Past this distance a weapon on the ground is not worth a draw call. */
const VIEW_DISTANCE = 50
const HOVER = 0.25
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
  instance: ModelInstance | null
}

export class GroundWeaponsView {
  readonly group = new THREE.Group()
  private readonly shown = new Map<number, Shown>()
  private readonly modelFactory: ModelSource
  private angle = 0

  constructor(modelFactory: ModelSource) {
    this.modelFactory = modelFactory
    this.group.name = 'ground-weapons'
  }

  update(
    dt: number,
    items: readonly Lying[],
    around: { x: number; z: number },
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
    for (const [id, shown] of this.shown) this.remove(id, shown)
    this.group.removeFromParent()
  }

  private add(item: Lying): Shown {
    const shown: Shown = { group: new THREE.Group(), instance: null }
    shown.group.position.set(item.x, item.y + HOVER, item.z)
    this.shown.set(item.id, shown)
    this.group.add(shown.group)
    this.modelFactory
      .create(WEAPON_MODELS[item.runtime.id].assetId, { castShadow: true })
      .then((instance) => {
        if (this.shown.get(item.id) !== shown) return instance.dispose()
        shown.instance = instance
        shown.group.add(centred(instance.object))
      })
      .catch((error: unknown) =>
        console.error('Cannot show a weapon on the ground', error),
      )
    return shown
  }

  private remove(id: number, { group, instance }: Shown): void {
    this.shown.delete(id)
    group.removeFromParent()
    instance?.dispose()
  }
}

/** Hide the arms and bring the bottom centre of the weapon to the origin. */
function centred(object: THREE.Object3D): THREE.Object3D {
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
