import * as THREE from "three"
import { AssetManager } from "@/game/render/asset-manager"
import { ASSET_TYPES, registerKnownAssets } from "@/game/render/asset-registry"
import { CameraManager } from "@/game/render/camera-manager"
import { ModelFactory } from "@/game/render/model-factory"
import { ModelLoader } from "@/game/render/model-loader"
import { Renderer } from "@/game/render/renderer"
import { SceneManager } from "@/game/render/scene-manager"

/** Rendering collaborators; `null` in a headless game. */
export interface RenderingDependencies {
  renderer: Renderer | null
  sceneManager: SceneManager | null
  cameraManager: CameraManager | null
  assetManager: AssetManager | null
  modelFactory: ModelFactory | null
}

/**
 * Build the rendering stack of a game instance. Nothing is created without a
 * canvas: the game stays headless in Node until the browser entry point hands
 * it one. Every resource created here is flagged as owned so `dispose()`
 * releases only what the game built itself.
 */
export const createRenderingStack = ({
  canvas,
  width,
  height,
  pixelRatio,
  renderer,
  sceneManager,
  cameraManager,
  assetManager,
  modelFactory,
}: RenderingDependencies & {
  canvas: HTMLCanvasElement | null
  width: number
  height: number
  pixelRatio?: number
}) => {
  const stack = {
    renderer,
    sceneManager,
    cameraManager,
    assetManager,
    modelFactory,
    owned: { world: false, renderer: false, sceneManager: false, cameraManager: false, assetManager: false, modelFactory: false, weaponRegistry: false },
  }

  if (!canvas) return stack

  if (!stack.sceneManager) {
    stack.sceneManager = new SceneManager()
    stack.owned.sceneManager = true
  }

  if (!stack.renderer) {
    stack.renderer = new Renderer({ canvas, width, height, pixelRatio, sceneManager: stack.sceneManager })
    stack.owned.renderer = true
  }

  if (!stack.cameraManager) {
    stack.cameraManager = new CameraManager({ aspect: width / height })
    stack.owned.cameraManager = true
  }

  if (!stack.assetManager) {
    const modelLoader = new ModelLoader()
    stack.assetManager = new AssetManager({
      loaders: { [ASSET_TYPES.MODEL]: modelLoader, [ASSET_TYPES.TEXTURE]: new THREE.TextureLoader() },
    })
    registerKnownAssets(stack.assetManager)
    stack.owned.assetManager = true

    if (!stack.modelFactory) {
      stack.modelFactory = new ModelFactory({ assetManager: stack.assetManager, modelLoader })
      stack.owned.modelFactory = true
    }
  } else if (!stack.modelFactory) {
    stack.modelFactory = new ModelFactory({ assetManager: stack.assetManager, modelLoader: new ModelLoader() })
    stack.owned.modelFactory = true
  }

  return stack
}
