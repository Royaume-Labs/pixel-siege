import { existsSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { CHEST_STYLES, chestModel, ITEM_MODELS } from "@/game/data/loot-models"
import { ZOMBIES } from "@/game/data/zombies/index"
import { ASSET_PATHS, filedAssetId, filedModel } from "@/game/render/asset-registry"
import { AssetManager } from "@/game/render/asset-manager"

describe("asset registry", () => {
  it("ships the model of every known asset", () => {
    for (const path of Object.values(ASSET_PATHS)) {
      expect(existsSync(`public/assets/${path}`), path).toBe(true)
    }
  })

  it("knows every zombie and everything lying on the map by its file, without being told at run time", () => {
    for (const kind of Object.keys(ZOMBIES)) expect(ASSET_PATHS[filedAssetId(`enemies/${kind}`)], kind).toBe(`models/enemies/${kind}.glb`)
    for (const model of [...CHEST_STYLES.map(chestModel), ...Object.values(ITEM_MODELS)]) {
      expect(ASSET_PATHS[filedAssetId(`loot/${model}`)], model).toBe(`models/loot/${model}.glb`)
    }
  })

  it("names a model the game did not know, a part of a map, registering it once", () => {
    const manager = new AssetManager()
    const id = filedAssetId("royaume/castle")

    expect(manager.has(id)).toBe(false)
    expect(filedModel(manager, "royaume/castle")).toBe(id)
    expect(filedModel(manager, "royaume/castle")).toBe(id)
    expect(manager.getPath(id)).toBe("/assets/models/royaume/castle.glb")
    manager.dispose()
  })
})
