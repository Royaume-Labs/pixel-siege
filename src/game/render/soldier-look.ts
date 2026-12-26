/*
 * Puts the pieces of a look on the bare soldier. A piece is every node named
 * `<piece>__<bone>` of its collection, hung as it is under that bone.
 */
import type * as THREE from 'three'

import { fileOfPiece, fullLook, type SoldierLook } from '../data/wardrobe.ts'
import { wardrobeAssetId } from './asset-registry.ts'
import type { ModelSource } from './model-factory.ts'

interface Dressed {
  worn?: THREE.Object3D[]
  /** The last look asked for: a slower one asked before is dropped. */
  asked?: SoldierLook
}

export async function dressSoldier(root: THREE.Object3D, look: SoldierLook, models: ModelSource, { castShadow = false } = {}) {
  const state = root.userData as Dressed
  state.asked = look
  const pieces = Object.values(fullLook(look)).filter(Boolean)

  const files = [...new Set(pieces.map((piece) => fileOfPiece(piece)!))]
  const collections = new Map(
    await Promise.all(
      files.map(async (file) => {
        const id = wardrobeAssetId(file)
        const { object } = await models.create(id, { castShadow })
        return [
          file,
          [...object.children],
        ] as const
      }),
    ),
  )

  if (state.asked !== look) return

  for (const node of state.worn ?? []) node.removeFromParent()

  state.worn = []

  for (const piece of pieces) {
    for (const node of collections.get(fileOfPiece(piece)!)!) {
      const [name, bone] = node.name.split('__')

      if (name !== piece) continue

      const target = root.getObjectByName(bone!)

      if (!target) continue

      target.add(node)
      state.worn.push(node)
    }
  }
}
