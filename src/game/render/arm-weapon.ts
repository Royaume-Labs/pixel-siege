/*
 * The weapon put in the hand of the arms or of the soldier, under their
 * `weapon_right` bone.
 */
import * as THREE from 'three'

import { KINGDOM_ARMS, type KingdomArm } from '../data/kingdom-arms.ts'
import { COMMON_SKIN, skinOf, type SkinDefinition } from '../data/skins.ts'
import { WEAPON_MODELS } from '../data/weapon-models.ts'
import { ArmLayer, clipsByName } from './arm-clips.ts'
import type { ModelSource } from './model-factory.ts'
import { paintSkin, seedOf } from './skin-paint.ts'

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

interface Painted {
  map: THREE.Texture
  glow: THREE.Texture | null
}

/** Painted once per weapon and skin, then shared by every holder. */
const painted = new Map<string, Promise<Painted>>()

function textureLike(base: THREE.Texture, image: HTMLCanvasElement) {
  const texture = base.clone()
  texture.source = new THREE.Source(image)
  texture.needsUpdate = true
  return texture
}

async function paint(
  base: THREE.Texture,
  weapon: string,
  { id, rarity, texture, universal }: SkinDefinition,
): Promise<Painted> {
  if (texture) {
    const map = await new THREE.TextureLoader().loadAsync(texture)
    map.flipY = false
    map.colorSpace = THREE.SRGBColorSpace
    map.magFilter = map.minFilter = THREE.NearestFilter
    return { map, glow: null }
  }
  const { width, height } = base.image as ImageBitmap
  const canvas = () =>
    Object.assign(document.createElement('canvas'), { width, height })
  const color = canvas()
  const context = color.getContext('2d', { willReadFrequently: true })!
  context.drawImage(base.image as ImageBitmap, 0, 0)
  const data = context.getImageData(0, 0, width, height)
  const shining = paintSkin(
    data.data,
    width,
    rarity as Exclude<typeof rarity, 'common'>,
    // A universal skin looks the same on every weapon.
    seedOf(universal ? id : `${weapon}:${id}`),
  )
  context.putImageData(data, 0, 0)
  let glow: THREE.Texture | null = null
  if (shining) {
    const lit = canvas()
    lit
      .getContext('2d')!
      .putImageData(new ImageData(new Uint8ClampedArray(shining), width), 0, 0)
    glow = textureLike(base, lit)
  }
  return { map: textureLike(base, color), glow }
}

/**
 * Lay a skin over the base texture of a weapon. The materials are copied:
 * the model cache shares them between every holder of the weapon.
 * @returns The copies, for the holder to free.
 */
export async function wearSkin(
  object: THREE.Object3D,
  weapon: string,
  skin: SkinDefinition,
): Promise<THREE.Material[]> {
  const meshes: THREE.Mesh[] = []
  object.traverse((node) => {
    if ((node as THREE.Mesh).isMesh) meshes.push(node as THREE.Mesh)
  })
  const base = (meshes[0]?.material as THREE.MeshStandardMaterial)?.map
  if (!base) return []
  const key = `${weapon}:${skin.id}`
  let textures = painted.get(key)
  if (!textures) {
    textures = paint(base, weapon, skin)
    painted.set(key, textures)
  }
  const { map, glow } = await textures
  return meshes.map((mesh) => {
    const material = (mesh.material as THREE.MeshStandardMaterial).clone()
    material.map = map
    material.emissiveMap = glow ?? map
    mesh.material = material
    if (glow) {
      // Lines and gems breathe.
      material.emissive.setScalar(1)
      mesh.onBeforeRender = () => {
        material.emissiveIntensity =
          0.9 + 0.35 * Math.sin(performance.now() / 320)
      }
    } else if (material.emissive.r > 0) {
      material.emissive.setScalar(GLOW)
    }
    return material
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
  const skin = skinOf(id, skinId ?? COMMON_SKIN)
  const worn =
    skin && skin.rarity !== 'common' ? await wearSkin(object, id, skin) : []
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
