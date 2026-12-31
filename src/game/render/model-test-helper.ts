import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { AssetManager } from "@/game/render/asset-manager"
import { ASSET_TYPES, registerKnownAssets } from "@/game/render/asset-registry"
import { ModelFactory } from "@/game/render/model-factory"
import { ModelLoader } from "@/game/render/model-loader"

/**
 * Test helper that loads the real models of `public/`
 * through the production asset pipeline (`AssetManager` → `ModelLoader` →
 * `ModelFactory`). Never imported by application code.
 */

let environmentInstalled = false

/**
 * `GLTFLoader` decodes embedded texture images through `createImageBitmap`
 * and reads `self.URL`; Node exposes neither. The stubs let the real loader
 * parse the `.glb` (geometry, skin, bones, clips, materials) in a test worker.
 */
export const ensureGlbNodeEnvironment = () => {
  if (environmentInstalled) return

  if (typeof globalThis.self === "undefined") {
    globalThis.self = globalThis as Window & typeof globalThis
  }

  if (typeof globalThis.createImageBitmap === "undefined") {
    globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} })
  }

  environmentInstalled = true
}

const readAssetBytes = (assetPath: string) => {
  const relative = assetPath.replace(/^\/+/, "")
  const filePath = fileURLToPath(new URL(`../../../public/${relative}`, import.meta.url))
  const buffer = readFileSync(filePath)
  return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)
}

/**
 * Parse the real GLB registered at `assetPath` with Three.js `GLTFLoader`.
 *
 * @param assetPath Resolved asset path, for example `/assets/models/character/player-soldier.glb`.
 */
export const parseAssetGlb = async (assetPath: string) => {
  ensureGlbNodeEnvironment()
  const loader = new GLTFLoader()
  return loader.parseAsync(readAssetBytes(assetPath), "")
}

/**
 * Build the real asset pipeline wired to the repository `public/` directory.
 */
export const createTestModelFactory = async () => {
  ensureGlbNodeEnvironment()
  const modelLoader = new ModelLoader()
  const assetManager = new AssetManager({
    loaders: {
      [ASSET_TYPES.MODEL]: {
        loadAsync: (path: string) => parseAssetGlb(path),
      },
      [ASSET_TYPES.TEXTURE]: {
        load: async () => new THREE.Texture(),
      },
    },
  })
  registerKnownAssets(assetManager)
  const modelFactory = new ModelFactory({ assetManager, modelLoader })
  return { assetManager, modelLoader, modelFactory }
}
