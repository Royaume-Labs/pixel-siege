import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { AssetManager } from './asset-manager.ts'
import { ASSET_TYPES, registerKnownAssets } from './asset-registry.ts'
import { ModelFactory } from './model-factory.ts'
import { ModelLoader } from './model-loader.ts'

/**
 * Test helper that loads the real `character-base.glb` file from `public/`
 * through the production asset pipeline (`AssetManager` → `ModelLoader` →
 * `ModelFactory`). Never imported by application code.
 */

let environmentInstalled = false

/**
 * `GLTFLoader` decodes embedded texture images through `createImageBitmap`
 * and reads `self.URL`; Node exposes neither. The stubs let the real loader
 * parse the `.glb` (geometry, skin, bones, clips, materials) in a test worker.
 */
export function ensureGlbNodeEnvironment() {
  if (environmentInstalled) return
  if (typeof globalThis.self === 'undefined') {
    globalThis.self = globalThis as Window & typeof globalThis
  }
  if (typeof globalThis.createImageBitmap === 'undefined') {
    globalThis.createImageBitmap = async () => ({
      width: 1,
      height: 1,
      close() {},
    })
  }
  environmentInstalled = true
}

function readAssetBytes(assetPath: string) {
  const relative = assetPath.replace(/^\/+/, '')
  const filePath = fileURLToPath(
    new URL(`../../../public/${relative}`, import.meta.url),
  )
  const buffer = readFileSync(filePath)
  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  )
}

/**
 * Parse the real GLB registered at `assetPath` with Three.js `GLTFLoader`.
 *
 * @param assetPath Resolved asset path, for example `/assets/models/character/character-base.glb`.
 */
export async function parseAssetGlb(assetPath: string) {
  ensureGlbNodeEnvironment()
  const loader = new GLTFLoader()
  return loader.parseAsync(readAssetBytes(assetPath), '')
}

/**
 * Build the real asset pipeline wired to the repository `public/` directory.
 */
export async function createCharacterModelFactory() {
  ensureGlbNodeEnvironment()
  const modelLoader = new ModelLoader()
  const assetManager = new AssetManager({
    loaders: {
      [ASSET_TYPES.MODEL]: {
        loadAsync: (path: string) => parseAssetGlb(path),
      },
      [ASSET_TYPES.TEXTURE]: { load: async () => new THREE.Texture() },
    },
  })
  registerKnownAssets(assetManager)
  const modelFactory = new ModelFactory({ assetManager, modelLoader })
  return { assetManager, modelLoader, modelFactory }
}
