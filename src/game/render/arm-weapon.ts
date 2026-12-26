/*
 * The weapon put in the hand of the arms or of the soldier, under their
 * `weapon_right` bone.
 */
import * as THREE from 'three'

import {
  KINGDOM_ARMS,
  type KingdomArm,
  type WeaponSkin,
} from '../data/kingdom-arms.ts'
import { WEAPON_MODELS } from '../data/weapon-models.ts'
import { ArmLayer, clipsByName } from './arm-clips.ts'
import type { ModelSource } from './model-factory.ts'

/** How much of their own colour the hands and weapons keep in the dark. */
const GLOW = 0.35

export interface HeldModel {
  arm: KingdomArm
  object: THREE.Object3D
  mixer: THREE.AnimationMixer
  layer: ArmLayer
  dispose(): void
}

/** Unlit faces would be black shapes against the dusk sky. */
export function brighten(root: THREE.Object3D) {
  root.traverse((node) => {
    const { material } = node as THREE.Mesh
    for (const entry of [material].flat()) {
      const standard = entry as THREE.MeshStandardMaterial | undefined
      if (!standard?.map || standard.emissiveMap) continue
      standard.emissiveMap = standard.map
      standard.emissive.setScalar(GLOW)
    }
  })
}

/**
 * Lay a skin over the base texture of a weapon. The materials are copied:
 * the model cache shares them between every holder of the weapon.
 */
export async function wearSkin(object: THREE.Object3D, skin: WeaponSkin) {
  const texture = await new THREE.TextureLoader().loadAsync(skin.texture)
  texture.flipY = false
  texture.colorSpace = THREE.SRGBColorSpace
  texture.magFilter = texture.minFilter = THREE.NearestFilter
  object.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (!mesh.isMesh) return
    const material = (mesh.material as THREE.MeshStandardMaterial).clone()
    material.map = texture
    if (material.emissiveMap) material.emissiveMap = texture
    mesh.material = material
  })
}

/**
 * `null` for a retired weapon, which has no model in the new hands. `skinId`
 * names one of the skins of the weapon; an unknown one keeps the base look.
 */
export async function heldWeapon(
  id: string,
  models: ModelSource,
  skinId?: string,
): Promise<HeldModel | null> {
  const arm = KINGDOM_ARMS[id]
  if (!arm) return null
  const instance = await models.create(WEAPON_MODELS[id]!.assetId, {
    castShadow: true,
  })
  const { object } = instance
  // The export leaves `weapon_right` half a turn away from the grip of the
  // hands: turned back, the barrel points ahead and the sights are on top.
  object.rotation.x = Math.PI
  brighten(object)
  const skin = arm.skins.find((entry) => entry.id === skinId)
  if (skin) await wearSkin(object, skin)
  const mixer = new THREE.AnimationMixer(object)
  return {
    arm,
    object,
    mixer,
    layer: new ArmLayer(mixer, clipsByName(instance.animations)),
    dispose: () => {
      mixer.stopAllAction()
      object.removeFromParent()
      instance.dispose()
    },
  }
}
