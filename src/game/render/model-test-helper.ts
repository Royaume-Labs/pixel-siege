import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { AssetManager } from "@/game/render/asset-manager"
import { ASSET_TYPES, registerKnownAssets } from "@/game/render/asset-registry"
import { ModelFactory, type ModelSource } from "@/game/render/model-factory"
import { ModelLoader, type GltfResource } from "@/game/render/model-loader"

/**
 * Test helper that loads the real models of `public/`
 * through the production asset pipeline (`AssetManager` → `ModelLoader` →
 * `ModelFactory`). Never imported by application code.
 */

let environmentInstalled = false

/**
 * `GLTFLoader` decodes embedded texture images through `createImageBitmap`
 * and reads `self.URL`; its file loader, which a `.gltf` goes through, emits
 * `ProgressEvent`s. Node exposes none. The stubs let the real loader parse
 * the models of `public/` in a test worker.
 */
export const ensureGlbNodeEnvironment = () => {
  if (environmentInstalled) return

  if (typeof globalThis.self === "undefined") {
    globalThis.self = globalThis as Window & typeof globalThis
  }

  if (typeof globalThis.createImageBitmap === "undefined") {
    globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} })
  }

  if (typeof globalThis.ProgressEvent === "undefined") {
    globalThis.ProgressEvent = class {
      lengthComputable = false
      loaded = 0
      total = 0
    } as unknown as typeof ProgressEvent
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

/**
 * The same pipeline over models a test makes: whichever model is asked for is filed under its own id, and `answer` gives it, by that id.
 */
export const createStubModelSource = (answer: (id: string) => Promise<GltfResource>): ModelSource => {
  ensureGlbNodeEnvironment()
  const assetManager = new AssetManager({
    loaders: {
      [ASSET_TYPES.MODEL]: {
        loadAsync: (url: string) => answer(url.slice(url.lastIndexOf("/") + 1).replace(/\.glb$/, "")),
      },
    },
  })
  const modelLoader = new ModelLoader()
  const factory = new ModelFactory({ assetManager, modelLoader })
  return {
    create: (id, options) => {
      if (!assetManager.has(id)) assetManager.register(id, `models/${id}.glb`)
      return factory.create(id, options)
    },
  }
}
