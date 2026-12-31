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
import { DEFAULT_LOOK, WARDROBE_COLLECTIONS } from "@/game/data/wardrobe"
import { ASSET_IDS } from "@/game/render/asset-registry"
import { createTestModelFactory } from "@/game/render/model-test-helper"
import { dressArms } from "@/game/render/soldier-look"
import { PlayerWeaponView, drawOnTop, reachOffScreen } from "@/game/render/weapon-view"

describe("reachOffScreen", () => {
  /** The bone of an arm, with a sleeve mesh under it. */
  const arm = (sleeve: string) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2).translate(0, -0.1, 0))
    mesh.name = sleeve
    const bone = new THREE.Object3D()
    bone.name = "arm_left"
    bone.add(mesh, new THREE.Object3D().add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1))))

    return {
      mesh,
      arms: new THREE.Group().add(bone),
    }
  }

  it("lengthens the sleeve past the shoulder, and only that end", () => {
    const { mesh, arms } = arm("arm_left_cubes")

    reachOffScreen(arms, "arm_left")
    reachOffScreen(arms, "arm_left")

    const box = mesh.geometry.boundingBox!
    expect(box.max.y).toBeCloseTo(0.55)
    expect(box.min.y).toBeCloseTo(-0.25)

    reachOffScreen(arms, "arm_left", 0.05)
    expect(mesh.geometry.boundingBox!.max.y).toBeCloseTo(0.05)
  })

  it("spares what hangs deeper than the bone", () => {
    const { arms } = arm("arm_left_cubes")
    const deeper = arms.getObjectByName("arm_left")!.children[1]!.children[0] as THREE.Mesh

    reachOffScreen(arms, "arm_left")

    expect(deeper.geometry.boundingBox).toBeNull()
    expect(() => reachOffScreen(arms, "arm_right")).not.toThrow()
  })

  /** A sleeve of two materials, as the loader makes it: a group of one mesh each. */
  const sleeveOfSeveralMaterials = () =>
    new THREE.Group().add(
      ...["solid", "glow"].map((kind) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2).translate(0, -0.1, 0))
        mesh.name = `top_01__arm_left_${kind}`
        return mesh
      }),
    )

  it("lengthens a sleeve of several materials, every mesh of it", () => {
    const { mesh, arms } = arm("arm_left_cubes")
    const sleeve = sleeveOfSeveralMaterials()
    sleeve.name = "top_01__arm_left"
    mesh.visible = false
    arms.getObjectByName("arm_left")!.add(sleeve)

    reachOffScreen(arms, "arm_left")
    reachOffScreen(arms, "arm_left", 0.05)

    for (const part of sleeve.children as THREE.Mesh[]) {
      expect(part.geometry.boundingBox!.max.y).toBeCloseTo(0.05)
      expect(part.geometry.boundingBox!.min.y).toBeCloseTo(-0.25)
    }
  })
})

describe("the sleeves of the looks on the real arms", () => {
  it("leave the screen with every top of every collection, as the ones of the base soldier do", async () => {
    const { modelFactory } = await createTestModelFactory()

    const arms = await modelFactory.create(ASSET_IDS.ARMS_FPS!, { castShadow: false })
    const tops = WARDROBE_COLLECTIONS.flatMap(({ pieces }) => pieces.filter(({ slot }) => slot === "top"))

    expect(tops.length).toBeGreaterThan(0)

    for (const { id, name } of tops) {
      await dressArms(arms.object, { ...DEFAULT_LOOK, top: id }, modelFactory)
      reachOffScreen(arms.object, "arm_left")
      reachOffScreen(arms.object, "arm_right")

      for (const side of ["left", "right"]) {
        const worn = arms.object.getObjectByName(`${id}__arm_${side}`)

        if (!worn) continue

        const sleeve: THREE.Mesh[] = []
        worn.traverse((node) => node instanceof THREE.Mesh && sleeve.push(node))
        expect(sleeve.length, `${name}`).toBeGreaterThan(0)

        // A glowing band lower on the arm stays where it is.
        const top = Math.max(
          ...sleeve.map((mesh) => {
            mesh.geometry.computeBoundingBox()
            return mesh.geometry.boundingBox!.max.y
          }),
        )
        expect(top, `${name}: ${worn.name}`).toBeCloseTo(0.55)
      }
    }
  })
})

describe("drawOnTop", () => {
  it("squeezes the depth of what is held, then gives it back", () => {
    const mesh = new THREE.Mesh()
    drawOnTop(new THREE.Group().add(mesh))
    const depthRange = vi.fn()
    const renderer = {
      getContext: () => ({ depthRange }),
    }

    for (const draw of [mesh.onBeforeRender, mesh.onAfterRender]) {
      draw.call(mesh, ...([renderer] as unknown as Parameters<typeof draw>))
    }

    expect(depthRange.mock.calls).toEqual([
      [0, 0.05],
      [0, 1],
    ])
  })
})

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
