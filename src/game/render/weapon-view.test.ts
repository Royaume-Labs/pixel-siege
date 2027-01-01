import * as THREE from "three"
import { describe, expect, it, vi } from "vitest"

// No image loader in Node: a skin file loads as a texture that remembers its file.
vi.mock("three", async (original) => {
  const actual = await original<typeof import("three")>()

  return {
    ...actual,
    TextureLoader: class {
      loadAsync(url: string) {
        return Promise.resolve(new actual.Texture(url))
      }
    },
  }
})

import { COMMON_SKIN, skinFile, skinsOf } from "@/game/data/skins"
import { createTestModelFactory } from "@/game/render/model-test-helper"
import { PlayerWeaponView } from "@/game/render/weapon-view"

describe("the weapon in the hands of the player", () => {
  const RIFLE = "rifle"
  const filesOf = (object: THREE.Object3D) => {
    const files: string[] = []
    object.traverse((node) => {
      const mesh = node as THREE.Mesh
      if (mesh.isMesh) files.push(String((mesh.material as THREE.MeshStandardMaterial).map?.source.data))
    })
    return files
  }

  it("takes the skin worn for it, and the next one chosen", async () => {
    const { modelFactory, assetManager } = await createTestModelFactory()
    const [PLAIN, OTHER] = skinsOf(RIFLE)
      .filter((skin) => skin.id !== COMMON_SKIN && !skin.glow)
      .map(({ id }) => id)

    const view = new PlayerWeaponView({ modelFactory, weaponId: RIFLE })

    view.setSkins({ [RIFLE]: PLAIN })
    await view.load()
    await vi.waitFor(() => expect(view.held?.object.parent).toBeTruthy())

    expect(new Set(filesOf(view.held!.object))).toEqual(new Set([skinFile(RIFLE, PLAIN!)]))

    view.setSkins({ [RIFLE]: OTHER })
    await vi.waitFor(() => {
      expect(view.held?.object.parent).toBeTruthy()
      expect(new Set(filesOf(view.held!.object))).toEqual(new Set([skinFile(RIFLE, OTHER!)]))
    })

    view.dispose()
    assetManager.dispose()
  })
})
