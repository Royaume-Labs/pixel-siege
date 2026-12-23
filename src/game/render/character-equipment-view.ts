import * as THREE from 'three'
import {
  getCharacterEquipment,
  getMountOffset,
} from '../data/character-equipment.ts'
import { ASSET_IDS } from './asset-registry.ts'
import { CHARACTER_REGIONS, CharacterRig } from './character-rig.ts'

/** Footwear that covers the base feet; flip-flops leave them visible. */
const CLOSED_FOOTWEAR = new Set([
  'combat-boots',
  'tactical-sneakers',
  'light-shoes',
  'winter-boots',
])

const ARM_BONE = /^(attach_(wrist|arm|shoulder)|arm_|hand_|f_|thumb_)/
const HEAD_BONE = /^(attach_head|attach_neck|head$|neck$)/

/** World rest position of a rig node, relative to the rig root. */
function restPosition(rig: { resetPose: () => void; root: { updateMatrixWorld: (arg0: boolean) => void; worldToLocal: (arg0: any) => any } }, node: { getWorldPosition: (arg0: THREE.Vector3) => any }) {
  rig.resetPose()
  rig.root.updateMatrixWorld(true)
  return rig.root.worldToLocal(node.getWorldPosition(new THREE.Vector3()))
}

/**
 * Mount equipment instances on one rig: each segment of a model moves onto the
 * rig node it is named after, so it follows the poses of that node.
 */
function mount(rig: CharacterRig, id: string, instance: { object: any; animations?: THREE.AnimationClip[] | undefined; dispose?: Function }, equippedIds: readonly string[]) {
  // The scene carries the slug too, so GLTFLoader renames the root node.
  const source =
    instance.object.getObjectByName(`${id}_1`) ??
    instance.object.getObjectByName(id)
  if (!source) throw new Error(`Equipment "${id}" has no "${id}" root node`)
  const offset = getMountOffset(id, equippedIds)
  return [...source.children].map((segment) => {
    const target = rig.root.getObjectByName(segment.name)
    if (!target) {
      throw new Error(`Character rig has no "${segment.name}" node for "${id}"`)
    }
    segment.position
      .add(new THREE.Vector3(...offset))
      .sub(restPosition(rig, target))
    target.add(segment)
    return { node: segment, bone: target.name }
  })
}

/**
 * The equipment worn by one rig. Owns the instances it was given; geometry and
 * materials stay shared with the cached assets.
 */
export class RigEquipment {
  declare segments: any
  declare coversFeet: boolean
  declare instances: { object: THREE.Object3D; animations?: THREE.AnimationClip[]; dispose: Function }[]
  declare rig: import("C:/Users/steel/Documents/Developpement/misc/pixel-siege/.claude/worktrees/ts/src/game/render/character-rig").CharacterRig
  /**
   * @param {import('./character-rig.ts').CharacterRig} rig
   * @param {readonly string[]} ids
   * @param {{ object: THREE.Object3D, animations?: THREE.AnimationClip[], dispose: Function }[]} instances
   *   One per id, in order.
   */
  constructor(rig: import('./character-rig.ts').CharacterRig, ids: readonly string[], instances: { object: THREE.Object3D; animations?: THREE.AnimationClip[]; dispose: Function }[]) {
    this.rig = rig
    this.instances = instances
    this.segments = ids.flatMap((id, i) => mount(rig, id, instances[i], ids))
    this.coversFeet = ids.some((id) => CLOSED_FOOTWEAR.has(id))
    // Looping clips run on their own; one-shot clips stay at rest.
    for (const instance of instances) {
      for (const clip of instance.animations ?? []) {
        if (clip.name === 'propeller_spin') rig.mixer.clipAction(clip).play()
      }
    }
  }

  /** Apply the view rules after the pose of the frame. */
  update(firstPerson: any, armsVisible: any) {
    for (const { node, bone } of this.segments) {
      node.visible =
        !(firstPerson && HEAD_BONE.test(bone)) &&
        (armsVisible || !ARM_BONE.test(bone))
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
 * @param {{ create: Function }} modelFactory
 * @param {readonly string[]} ids
 * @param {string} [body] Id of the body the items are fitted to.
 */
export function createEquipmentInstances(modelFactory: { create: Function }, ids: readonly string[], body: string) {
  return Promise.all(
    ids.map((id) => {
      const { assetId, femaleModel } = getCharacterEquipment(id)
      const fit =
        body === 'female' && femaleModel ? `${assetId}_FEMALE` : assetId
      return modelFactory.create(ASSET_IDS[fit], { castShadow: true })
    }),
  )
}
