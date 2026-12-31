import { existsSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { ASSET_PATHS } from "@/game/render/asset-registry"

describe("asset registry", () => {
  it("ships the model of every known asset", () => {
    for (const path of Object.values(ASSET_PATHS)) {
      expect(existsSync(`public/assets/${path}`), path).toBe(true)
    }
  })
})
