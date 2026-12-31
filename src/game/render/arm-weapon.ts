/*
 * The weapon put in the hand of the arms or of the soldier, under their
 * `weapon_right` bone.
 */
import * as THREE from "three"

import { composeWeapon, type Theme } from "@/game/render/attachment-view"
import { armAssetId, KINGDOM_ARMS, type KingdomArm } from "@/game/data/kingdom-arms"
import { COMMON_SKIN, skinFile, skinOf, type SkinDefinition } from "@/game/data/skins"
import { ArmLayer, clipsByName } from "@/game/render/arm-clips"
import type { ModelSource } from "@/game/render/model-factory"
import type { AttachmentLoadout } from "@/game/weapons/attachments"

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
export const brighten = (root: THREE.Object3D) => {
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

const skinTexture = (url: string, repeat: number) => {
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
export const wearSkin = async (object: THREE.Object3D, weapon: string, { id, glow, anim }: SkinDefinition): Promise<THREE.Material[]> => {
  const [frames = 1, speed = 0, repeat = 1] = anim ?? []
  const [map, shining] = await Promise.all([skinTexture(skinFile(weapon, id), repeat), glow ? skinTexture(skinFile(weapon, id, "-glow"), repeat) : null])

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

/** The image of the texture a weapon is painted with, before any skin covers it; every mesh of a weapon shares it. */
const baseImage = (object: THREE.Object3D): Theme["base"] | null => {
  let image: Theme["base"] | null = null
  object.traverse((node) => {
    const map = ((node as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined)?.map
    if (!image && map?.image) image = map.image as Theme["base"]
  })
  return image
}

/**
 * `null` for a weapon with no model. `skinId` names one of the skins of the
 * weapon; an unknown one keeps the base look. `attachments` are hung on the
 * weapon after its skin: its parts wear the skin as the base does, and what
 * is mounted takes the colours the skin gives to the colours of the base.
 */
export const heldWeapon = async (id: string, models: ModelSource, skinId?: string, attachments: AttachmentLoadout = {}): Promise<HeldModel | null> => {
  const arm = KINGDOM_ARMS[id]

  if (!arm) return null

  const instance = await models.create(armAssetId(id)!, { castShadow: true })

  const { object } = instance
  // The export leaves `weapon_right` half a turn away from the grip of the
  // hands: turned back, the barrel points ahead and the sights are on top.
  object.rotation.x = Math.PI
  brighten(object)
  const base = baseImage(object)
  const skin = skinOf(id, skinId ?? COMMON_SKIN)
  const skinned = !!skin && skin.id !== COMMON_SKIN
  /** Lays the skin over a thing of the weapon; a skin that cannot load leaves it in its base look. */
  const wornOf = (thing: THREE.Object3D) =>
    skinned
      ? wearSkin(thing, id, skin!).catch((error: unknown) => {
          console.warn("Cannot load a skin", error)
          return []
        })
      : Promise.resolve([])
  let worn: THREE.Material[] = []
  let theme: Theme | null = null

  if (skinned) {
    worn = await wornOf(object)
    // The table of the skin is read off its texture and the base's: what it makes of each colour.
    theme = base
      ? await skinTexture(skinFile(id, skin!.id), skin!.anim?.[2] ?? 1)
          .then((map) => ({ base, worn: map.image as Theme["worn"] }))
          .catch(() => null)
      : null
  }

  const mounted = await composeWeapon(object, id, attachments, models, {
    theme,
    dress: async (part) => {
      // A part of the base is painted as the base is: the skin over its own texture.
      brighten(part)
      return wornOf(part)
    },
  })

  for (const hung of mounted.objects) brighten(hung)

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

      mounted.dispose()
      instance.dispose()
    },
  }
}
