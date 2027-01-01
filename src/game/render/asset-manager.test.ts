import * as THREE from "three"
import { describe, expect, it, vi } from "vitest"
import { AssetManager, resolveAssetPath } from "@/game/render/asset-manager"

describe("AssetManager", () => {
  it("loads cached assets once and exposes them", async () => {
    const loader = { load: vi.fn(async (url: string) => ({ url })) }
    const manager = new AssetManager({
      loaders: { model: loader },
    })
    manager.register("WEAPON_PISTOL", "models/pistol.glb")

    expect(manager.get("WEAPON_PISTOL")).toBeUndefined()

    const first = await manager.load("WEAPON_PISTOL")

    const second = await manager.load("WEAPON_PISTOL")

    expect(first).toEqual({ url: "/assets/models/pistol.glb" })
    expect(second).toBe(first)
    expect(loader.load).toHaveBeenCalledTimes(1)
    expect(manager.isLoaded("WEAPON_PISTOL")).toBe(true)
    expect(manager.get("WEAPON_PISTOL")).toBe(first)
  })

  it("prevents duplicate simultaneous loads", async () => {
    let resolveLoad: ((asset: unknown) => void) | undefined
    const loader = {
      load: vi.fn(
        () =>
          new Promise((resolve) => {
            resolveLoad = resolve
          }),
      ),
    }
    const manager = new AssetManager({
      loaders: { model: loader },
    })
    manager.register("PLAYER_MODEL", "models/player.glb")

    const first = manager.load("PLAYER_MODEL")
    const second = manager.load("PLAYER_MODEL")

    expect(second).toBe(first)
    expect(manager.isLoading("PLAYER_MODEL")).toBe(true)
    expect(loader.load).toHaveBeenCalledTimes(1)

    resolveLoad!({
      scene: {},
    })
    await first

    expect(manager.isLoading("PLAYER_MODEL")).toBe(false)
    expect(manager.isLoaded("PLAYER_MODEL")).toBe(true)
    expect(await manager.load("PLAYER_MODEL")).toEqual({
      scene: {},
    })
    expect(loader.load).toHaveBeenCalledTimes(1)
  })

  it("reports loading failures and allows a retry", async () => {
    const loader = { load: vi.fn().mockRejectedValueOnce(new Error("404 not found")).mockResolvedValueOnce({ scene: "loaded" }) }
    const manager = new AssetManager({
      loaders: { model: loader },
    })
    manager.register("ENEMY_GRUNT", "models/grunt.glb")

    await expect(manager.load("ENEMY_GRUNT")).rejects.toThrow('Failed to load asset "ENEMY_GRUNT" from "/assets/models/grunt.glb": 404 not found')
    expect(manager.isLoading("ENEMY_GRUNT")).toBe(false)
    expect(manager.isLoaded("ENEMY_GRUNT")).toBe(false)

    await expect(manager.load("ENEMY_GRUNT")).resolves.toEqual({ scene: "loaded" })
    expect(loader.load).toHaveBeenCalledTimes(2)
  })

  it("releases the geometry, materials and textures of a glTF source", async () => {
    const texture = new THREE.DataTexture(new Uint8Array(4), 1, 1)
    const geometry = new THREE.BoxGeometry()
    const material = new THREE.MeshLambertMaterial({ map: texture })
    const scene = new THREE.Group()
    scene.add(new THREE.Mesh(geometry, material))
    const gltf = {
      scene,
      animations: [],
    }
    const manager = new AssetManager({
      loaders: {
        model: { loadAsync: vi.fn(async () => gltf) },
      },
    })
    manager.register("ENEMY_GRUNT", "models/grunt.glb")
    await manager.load("ENEMY_GRUNT")

    const geometryDispose = vi.spyOn(geometry, "dispose")
    const materialDispose = vi.spyOn(material, "dispose")
    const textureDispose = vi.spyOn(texture, "dispose")

    expect(manager.unload("ENEMY_GRUNT")).toBe(true)
    expect(geometryDispose).toHaveBeenCalledTimes(1)
    expect(materialDispose).toHaveBeenCalledTimes(1)
    expect(textureDispose).toHaveBeenCalledTimes(1)
  })

  it("unloads cached resources and can unregister identifiers", async () => {
    const asset = { dispose: vi.fn() }
    const loader = { load: vi.fn(async () => asset) }
    const manager = new AssetManager({
      loaders: { model: loader },
    })
    manager.register("ENVIRONMENT_BARREL", "models/barrel.glb")

    await manager.load("ENVIRONMENT_BARREL")
    expect(manager.unload("UNKNOWN")).toBe(false)
    expect(manager.unload("ENVIRONMENT_BARREL")).toBe(true)

    expect(asset.dispose).toHaveBeenCalledTimes(1)
    expect(manager.isLoaded("ENVIRONMENT_BARREL")).toBe(false)
    expect(manager.has("ENVIRONMENT_BARREL")).toBe(true)

    await manager.load("ENVIRONMENT_BARREL")
    expect(manager.unregister("ENVIRONMENT_BARREL")).toBe(true)
    expect(manager.has("ENVIRONMENT_BARREL")).toBe(false)
    expect(asset.dispose).toHaveBeenCalledTimes(2)
  })

  it("disposes every cached resource and becomes unusable", async () => {
    const asset = { dispose: vi.fn() }
    const manager = new AssetManager({
      loaders: {
        model: { load: vi.fn(async () => asset) },
      },
    })
    manager.register("WEAPON_ROCKET", "models/rocket.glb")
    await manager.load("WEAPON_ROCKET")

    manager.dispose()
    manager.dispose()

    expect(asset.dispose).toHaveBeenCalledTimes(1)
    expect(manager.get("WEAPON_ROCKET")).toBeUndefined()
    expect(manager.ids()).toEqual([])
    expect(manager.disposed).toBe(true)
    await expect(manager.load("WEAPON_ROCKET")).rejects.toThrow("disposed")
    expect(() => manager.register("X", "x.glb")).toThrow("disposed")
  })
})

describe("asset path validation", () => {
  it("rejects traversal and backslashes, naming the path", () => {
    for (const path of ["../secret.glb", "models/../../a.glb", "models\\a.glb"]) {
      expect(() => resolveAssetPath(path)).toThrow(`Invalid asset path: "${path}"`)
    }

    expect(resolveAssetPath("models/a..b.glb")).toBe("/assets/models/a..b.glb")
  })
})
