import * as THREE from 'three'
import {
  getCharacterEquipment,
  getMountOffset,
} from '../data/character-equipment.ts'
import { ASSET_IDS } from './asset-registry.ts'
import { CHARACTER_REGIONS, CharacterRig } from './character-rig.ts'
import type { ModelSource } from './model-factory.ts'

/** One equipment model; `ModelInstance` fits it. */
export interface EquipmentInstance {
  object: THREE.Object3D
  animations?: THREE.AnimationClip[]
  dispose(): void
}

/** Footwear that covers the base feet; flip-flops leave them visible. */
const CLOSED_FOOTWEAR = new Set([
  'combat-boots',
  'tactical-sneakers',
  'light-shoes',
  'winter-boots',
])

const ARM_BONE = /^(attach_(wrist|arm|shoulder)|arm_|hand_|f_|thumb_)/
/** In first person only hands and wrists are dressed: the rest floats in view. */
const HAND_BONE = /^(attach_wrist|hand_)/
const HEAD_BONE = /^(attach_head|attach_neck|head$|neck$)/

/** World rest position of a rig node, relative to the rig root. */
function restPosition(rig: CharacterRig, node: THREE.Object3D) {
  rig.resetPose()
  rig.root.updateMatrixWorld(true)
  return rig.root.worldToLocal(node.getWorldPosition(new THREE.Vector3()))
}

/**
 * Mount equipment instances on one rig: each segment of a model moves onto the
 * rig node it is named after, so it follows the poses of that node.
 */
function mount(
  rig: CharacterRig,
  id: string,
  instance: EquipmentInstance,
  equippedIds: readonly string[],
  root: THREE.Object3D = rig.root,
  accept: RegExp | null = null,
) {
  // The scene carries the slug too, so GLTFLoader renames the root node.
  const source =
    instance.object.getObjectByName(`${id}_1`) ??
    instance.object.getObjectByName(id)
  if (!source) throw new Error(`Equipment "${id}" has no "${id}" root node`)
  const offset = getMountOffset(id, equippedIds)
  const segments = [...source.children].filter(
    ({ name }) => !accept || accept.test(name),
  )
  return segments.map((segment) => {
    const target = root.getObjectByName(segment.name)
    if (!target) {
      throw new Error(`Character rig has no "${segment.name}" node for "${id}"`)
    }
    // Measured on the character rig, even when the piece goes on other arms:
    // those stand wherever their weapon puts them.
    const rest = rig.root.getObjectByName(segment.name)
    if (!rest) throw new Error(`Character rig has no "${segment.name}" node`)
    segment.position
      .add(new THREE.Vector3(...offset))
      .sub(restPosition(rig, rest))
    target.add(segment)
    return { node: segment, bone: target.name, id }
  })
}

/** Give the `material` of an instance another bitmap, on a copy of its own. */
export function applyCamo(
  instance: EquipmentInstance,
  material: string,
  texture: THREE.Texture,
) {
  const copies = new Map<THREE.Material, THREE.Material>()
  instance.object.traverse((node) => {
    const mesh = node as THREE.Mesh<
      THREE.BufferGeometry,
      THREE.MeshStandardMaterial
    >
    if (mesh.material?.name !== material) return
    let copy = copies.get(mesh.material) as
      THREE.MeshStandardMaterial | undefined
    if (!copy) {
      copy = retextured(mesh.material, texture)
      copies.set(mesh.material, copy)
    }
    mesh.material = copy
  })
  return [...copies.values()]
}

/** A copy of `material` showing `texture`, sampled like its own bitmap. */
export function retextured<T extends THREE.Material & { map?: unknown }>(
  material: T,
  texture: THREE.Texture,
) {
  const map = material.map as THREE.Texture
  const bitmap = texture
  bitmap.flipY = map.flipY
  bitmap.colorSpace = map.colorSpace
  bitmap.magFilter = map.magFilter
  bitmap.minFilter = map.minFilter
  bitmap.wrapS = map.wrapS
  bitmap.wrapT = map.wrapT
  bitmap.generateMipmaps = map.generateMipmaps
  bitmap.needsUpdate = true
  const copy = material.clone() as T & { map: THREE.Texture }
  copy.map = bitmap
  return copy
}

/**
 * The arm and hand pieces of a list of equipment, on arms that are not those of
 * the character: the rigged weapons carry their own, on the same skeleton.
 *
 * @param rest The character rig, which gives the rest pose of the bones.
 */
export function dressArms(
  rest: CharacterRig,
  arms: THREE.Object3D,
  ids: readonly string[],
  instances: EquipmentInstance[],
  firstPerson = false,
) {
  const bones = firstPerson ? HAND_BONE : ARM_BONE
  const segments = ids.flatMap((id, i) =>
    mount(rest, id, instances[i], ids, arms, bones),
  )
  return {
    segments,
    dispose() {
      for (const { node } of segments) node.removeFromParent()
      for (const instance of instances) instance.dispose()
    },
  }
}

/**
 * The equipment worn by one rig. Owns the instances it was given; geometry and
 * materials stay shared with the cached assets.
 */
export class RigEquipment {
  declare segments: { node: THREE.Object3D; bone: string; id: string }[]
  declare coversFeet: boolean
  declare instances: EquipmentInstance[]
  declare rig: CharacterRig
  declare pullDown: THREE.AnimationAction | null
  declare relaxed: boolean
  /** `instances` holds one model per id, in order. */
  constructor(
    rig: CharacterRig,
    ids: readonly string[],
    instances: EquipmentInstance[],
  ) {
    this.rig = rig
    this.instances = instances
    this.segments = ids.flatMap((id, i) => mount(rig, id, instances[i], ids))
    this.coversFeet = ids.some((id) => CLOSED_FOOTWEAR.has(id))
    this.pullDown = null
    this.relaxed = false
    // Looping clips run on their own; one-shot clips stay at rest.
    for (const instance of instances) {
      for (const clip of instance.animations ?? []) {
        if (clip.name === 'propeller_spin') rig.mixer.clipAction(clip).play()
        if (clip.name === 'gaiter_pull_down') {
          this.pullDown = rig.mixer.clipAction(clip)
          this.pullDown.setLoop(THREE.LoopOnce, 1)
          this.pullDown.clampWhenFinished = true
        }
      }
    }
  }

  /** Pull the neck gaiter down when nothing threatens, up again in a fight. */
  relax(relaxed: boolean) {
    const action = this.pullDown
    if (!action || relaxed === this.relaxed) return
    this.relaxed = relaxed
    const from = action.time
    action.reset()
    action.timeScale = relaxed ? 1 : -1
    action.time = relaxed ? from : from || action.getClip().duration
    action.play()
  }

  /** Apply the view rules after the pose of the frame. */
  update(firstPerson: boolean, armsVisible: boolean) {
    for (const { node, bone, id } of this.segments) {
      // The player never sees their own back (a pack's straps would float),
      // and a throat collar fills the view when looking down.
      const unseen =
        HEAD_BONE.test(bone) ||
        id === 'neck-protector' ||
        getCharacterEquipment(id).slot === 'back'
      node.visible =
        !(firstPerson && unseen) && (armsVisible || !ARM_BONE.test(bone))
    }
    if (this.coversFeet) {
      this.rig.setRegionVisible(CHARACTER_REGIONS.FEET, false)
    }
  }

  dispose() {
    this.rig.mixer.stopAllAction()
    for (const { node } of this.segments) node.removeFromParent()
    for (const instance of this.instances) instance.dispose()
    this.rig.setRegionVisible(CHARACTER_REGIONS.FEET, true)
  }
}

/**
 * Instantiate the models of an equipment list.
 *
 * @param [body] Id of the body the items are fitted to.
 */
export function createEquipmentInstances(
  modelFactory: ModelSource,
  ids: readonly string[],
  body?: string,
) {
  return Promise.all(
    ids.map((id) => {
      const { assetId, femaleModel } = getCharacterEquipment(id)
      const fit =
        body === 'female' && femaleModel ? `${assetId}_FEMALE` : assetId
      return modelFactory.create(ASSET_IDS[fit as keyof typeof ASSET_IDS], {
        castShadow: true,
      })
    }),
  )
}
