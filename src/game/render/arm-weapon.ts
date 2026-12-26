/*
 * The weapon put in the hand of the arms or of the soldier, under their
 * `weapon_right` bone.
 */
import * as THREE from 'three'

import { KINGDOM_ARMS, type KingdomArm } from '../data/kingdom-arms.ts'
import {
  COMMON_SKIN,
  skinFile,
  skinOf,
  type SkinDefinition,
} from '../data/skins.ts'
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

/** Loaded once per file, then shared by every holder. */
const loaded = new Map<string, Promise<THREE.Texture>>()

function skinTexture(url: string, repeat: number) {
  let texture = loaded.get(url)
  if (!texture) {
    texture = new THREE.TextureLoader().loadAsync(url).then((map) => {
      map.flipY = false
      map.colorSpace = THREE.SRGBColorSpace
      map.magFilter = map.minFilter = THREE.NearestFilter
      map.generateMipmaps = false
      map.repeat.set(1, repeat)
      return map
    })
    loaded.set(url, texture)
    // Tried again the next time.
    texture.catch(() => loaded.delete(url))
  }
  return texture
}

/**
 * Lay a skin over the base texture of a weapon. The materials are copied:
 * the model cache shares them between every holder of the weapon.
 * @returns The copies, for the holder to free.
 */
export async function wearSkin(
  object: THREE.Object3D,
  weapon: string,
  { id, glow, anim }: SkinDefinition,
): Promise<THREE.Material[]> {
  const [frames = 1, speed = 0, repeat = 1] = anim ?? []
  const [map, shining] = await Promise.all([
    skinTexture(skinFile(weapon, id), repeat),
    glow ? skinTexture(skinFile(weapon, id, '-glow'), repeat) : null,
  ])
  const materials: THREE.Material[] = []
  object.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (!mesh.isMesh) return
    const material = (mesh.material as THREE.MeshStandardMaterial).clone()
    material.map = map
    material.emissiveMap = shining ?? map
    material.emissive.setScalar(shining ? 1 : GLOW)
    mesh.material = material
    materials.push(material)
    if (!anim) return
    mesh.onBeforeRender = () => {
      const frame = Math.floor((performance.now() / 1000) * speed) % frames
      map.offset.y = frame / frames
      if (shining) shining.offset.y = frame / frames
    }
  })
  return materials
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
  const skin = skinOf(id, skinId ?? COMMON_SKIN)
  let worn: THREE.Material[] = []
  if (skin && skin.id !== COMMON_SKIN) {
    // A skin that cannot load leaves the weapon in its base look.
    worn = await wearSkin(object, id, skin).catch((error: unknown) => {
      console.warn('Cannot load a skin', error)
      return []
    })
  }
  const mixer = new THREE.AnimationMixer(object)
  return {
    arm,
    object,
    mixer,
    layer: new ArmLayer(mixer, clipsByName(instance.animations)),
    dispose: () => {
      mixer.stopAllAction()
      object.removeFromParent()
      for (const material of worn) material.dispose()
      instance.dispose()
    },
  }
}
