import * as THREE from "three"
import { describe, expect, it, vi } from "vitest"
import { AssetManager } from "@/game/render/asset-manager"
import { ModelFactory } from "@/game/render/model-factory"
import { ModelLoader } from "@/game/render/model-loader"

const createSourceGltf = () => {
  const scene = new THREE.Group()
  scene.name = "source"
  const geometry = new THREE.BoxGeometry()
  const material = new THREE.MeshBasicMaterial()
  const mesh = new THREE.Mesh(geometry, material)
  mesh.name = "body"
  scene.add(mesh)
  return {
    scene,
    animations: [new THREE.AnimationClip("idle")],
  }
}

const createFactory = (gltf = createSourceGltf()) => {
  const loader = { loadAsync: vi.fn(async () => gltf) }
  const modelLoader = new ModelLoader({ loader })
  const assetManager = new AssetManager({
    loaders: { model: modelLoader },
  })
  assetManager.register("PLAYER_MODEL", "models/player.glb")
  const factory = new ModelFactory({ assetManager, modelLoader })
  return { factory, assetManager, modelLoader, loader, gltf }
}

describe("ModelFactory", () => {
  it("creates isolated instances from the same cached model", async () => {
    const { factory, loader, gltf } = createFactory()

    const first = await factory.create("PLAYER_MODEL")

    const second = await factory.create("PLAYER_MODEL")

    expect(loader.loadAsync).toHaveBeenCalledTimes(1)
    expect(first.object).not.toBe(second.object)
    expect(first.object).not.toBe(gltf.scene)
    expect((first.object.children[0] as THREE.Mesh).geometry).toBe((second.object.children[0] as THREE.Mesh).geometry)
    first.object.position.set(5, 0, 0)
    expect(second.object.position.toArray()).toEqual([0, 0, 0])

    first.dispose()
    first.dispose()
    expect(first.disposed).toBe(true)
    expect(second.disposed).toBe(false)
    expect((second.object.children[0] as THREE.Mesh).geometry).toBeDefined()
  })

  it("rejects unregistered models and propagates loading errors", async () => {
    const { factory } = createFactory()
    expect(factory.hasModel("ENEMY_DRONE")).toBe(false)
    expect(factory.hasModel("PLAYER_MODEL")).toBe(true)

    await expect(factory.create("ENEMY_DRONE")).rejects.toThrow("not registered")

    const failing = createFactory()
    failing.loader.loadAsync.mockRejectedValueOnce(new Error("corrupt file"))
    await expect(failing.factory.create("PLAYER_MODEL")).rejects.toThrow("corrupt file")
  })

  it("refuses new instances after dispose", async () => {
    const { factory } = createFactory()

    factory.dispose()
    factory.dispose()

    await expect(factory.create("PLAYER_MODEL")).rejects.toThrow("disposed")
  })
})
