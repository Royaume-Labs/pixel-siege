/*
 * Puts the pieces of a look on the bare soldier, or on the first-person arms.
 * A piece is every node named `<piece>__<bone>` of its collection, hung as it
 * is under that bone. The bare head gets the mouth the export leaves out.
 */
import * as THREE from "three"

import { brighten } from "@/game/render/arm-weapon"
import { collectionOfPiece, fullLook, type SoldierLook } from "@/game/data/wardrobe"
import { wardrobeAssetId } from "@/game/render/asset-registry"
import type { ModelSource } from "@/game/render/model-factory"

/**
 * The mouth the export leaves out: a dark voxel under the eyes, on the chin,
 * in units of the head bone. A shade of the skin between its dark line
 * (`d17a55`) and the eyes (`1a1516`).
 */
export const MOUTH = Object.freeze({ x: 0, y: 0.125, z: -0.3, width: 0.075, height: 0.03, depth: 0.0125 })
export const MOUTH_NAME = "mouth"

const mouthGeometry = new THREE.BoxGeometry(MOUTH.width, MOUTH.height, MOUTH.depth)
const mouthMaterial = new THREE.MeshStandardMaterial({ color: 0xa8553a, roughness: 1, metalness: 0 })
const mouthRay = new THREE.Raycaster()
/** What each piece of the head has in front of the mouth, by its geometry. */
const mouthCovered = new WeakMap<THREE.BufferGeometry, boolean>()

/**
 * Whether a piece hung under the head has a face of its own in front of the
 * mouth: a ray leaves the skin at each end of the mouth and at its middle.
 */
const coversMouth = (head: THREE.Object3D, node: THREE.Object3D): boolean => {
  node.updateWorldMatrix(true, true)
  const meshes: THREE.Mesh[] = []
  node.traverse((child) => {
    if (child instanceof THREE.Mesh) meshes.push(child)
  })

  for (const x of [MOUTH.x - MOUTH.width / 2, MOUTH.x, MOUTH.x + MOUTH.width / 2]) {
    mouthRay.ray.origin.set(x, MOUTH.y, MOUTH.z)
    head.localToWorld(mouthRay.ray.origin)
    mouthRay.ray.direction.set(0, 0, -1).transformDirection(head.matrixWorld)
    mouthRay.far = Infinity

    for (const mesh of meshes) {
      let hit = mouthCovered.get(mesh.geometry)

      if (hit === undefined) {
        hit = mouthRay.intersectObject(mesh, false).length > 0
        mouthCovered.set(mesh.geometry, hit)
      }

      if (hit) return true
    }
  }

  return false
}

interface Dressed {
  worn?: THREE.Object3D[]
  /** The mouth of the bare head, hidden by a piece that covers it. */
  mouth?: THREE.Mesh
  /** The last look asked for: a slower one asked before is dropped. */
  asked?: SoldierLook
}

interface ArmDressed {
  worn: THREE.Object3D[]
  asked?: SoldierLook
  /** Copies made for this view alone, freed with the pieces. */
  owned: { dispose(): void }[]
}

/** The arms as exported: one mesh named `<bone>_cubes` per bone. */
const ARM_BONES = ["arm", "forearm", "hand", "fingers", "fingertips", "thumb"].flatMap((bone) => [`${bone}_left`, `${bone}_right`])

const armState = (root: THREE.Object3D) =>
  (root.userData.arms ??= {
    worn: [],
    owned: [],
  }) as ArmDressed

/** Instances of the pieces of the look, by file of collection. */
const collectionsOf = async (look: SoldierLook, models: ModelSource, castShadow: boolean) => {
  const pieces = Object.values(fullLook(look)).filter(Boolean)

  const files = [...new Set(pieces.map((piece) => collectionOfPiece(piece)!))]

  return new Map(
    await Promise.all(
      files.map(async (file) => {
        const id = wardrobeAssetId(file)
        const { object } = await models.create(id, { castShadow })
        return [file, [...object.children]] as const
      }),
    ),
  )
}

export const dressSoldier = async (root: THREE.Object3D, look: SoldierLook, models: ModelSource, { castShadow = false } = {}) => {
  const state = root.userData as Dressed
  state.asked = look
  const pieces = Object.values(fullLook(look)).filter(Boolean)

  const collections = await collectionsOf(look, models, castShadow)

  if (state.asked !== look) return

  for (const node of state.worn ?? []) node.removeFromParent()

  state.worn = []

  const head = root.getObjectByName("head")

  for (const piece of pieces) {
    for (const node of collections.get(collectionOfPiece(piece)!)!) {
      const [name, bone] = node.name.split("__")

      if (name !== piece) continue

      const target = root.getObjectByName(bone!)

      if (!target) continue

      target.add(node)
      state.worn.push(node)
    }
  }

  if (!head) return

  const mouth = (state.mouth ??= new THREE.Mesh(mouthGeometry, mouthMaterial))
  mouth.name = MOUTH_NAME
  mouth.position.set(MOUTH.x, MOUTH.y, MOUTH.z)
  mouth.castShadow = castShadow
  // A cagoule, a mask or a beard has its own face there.
  mouth.visible = !state.worn.some((node) => node.parent === head && coversMouth(head, node))

  if (mouth.parent !== head) head.add(mouth)
}

/**
 * Sleeves and gloves of a look over the first-person arms. The arms have the
 * bones of the soldier, so a piece hangs there as it does on him; a bone the
 * look leaves bare keeps the arm as exported.
 *
 * A piece shares what it is made of with every soldier wearing it: the view
 * gets copies, which it stretches and lights as it does its own arms.
 *
 * @returns The pieces hung, or `undefined` when a newer look replaced this one.
 */
export const dressArms = async (root: THREE.Object3D, look: SoldierLook, models: ModelSource) => {
  const state = armState(root)
  state.asked = look
  const collections = await collectionsOf(look, models, false)

  if (state.asked !== look) return undefined

  bareArms(root)

  const covered = new Set<string>()

  for (const piece of Object.values(fullLook(look))) {
    for (const node of collections.get(collectionOfPiece(piece)!) ?? []) {
      const [name, bone] = node.name.split("__")

      if (name !== piece) continue

      const target = root.getObjectByName(bone!)

      if (!target) continue

      state.owned.push(...copyForView(node))
      brighten(node)
      target.add(node)
      state.worn.push(node)
      covered.add(bone!)
    }
  }

  for (const bone of ARM_BONES) {
    const own = root.getObjectByName(`${bone}_cubes`)

    if (own) own.visible = !covered.has(bone)
  }

  return state.worn
}

/** Takes the pieces off and frees their copies; the exported arms show again. */
export const bareArms = (root: THREE.Object3D) => {
  const state = armState(root)

  for (const node of state.worn) node.removeFromParent()

  for (const copy of state.owned) copy.dispose()

  state.worn = []
  state.owned = []

  for (const bone of ARM_BONES) {
    const own = root.getObjectByName(`${bone}_cubes`)

    if (own) own.visible = true
  }
}

/** Copies of the meshes of `node`: a geometry the sleeves stretch, materials the view lights. */
const copyForView = (node: THREE.Object3D) => {
  const owned: { dispose(): void }[] = []

  node.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return

    child.geometry = child.geometry.clone()
    owned.push(child.geometry)
    const materials = [child.material].flat().map((material) => {
      const copy = material.clone()
      owned.push(copy)
      return copy
    })
    child.material = materials.length === 1 ? materials[0]! : materials
  })

  return owned
}
