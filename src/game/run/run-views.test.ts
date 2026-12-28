import * as THREE from "three"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

import { Game } from "@/game/core/game"
import type { DropView } from "@/game/render/drop-view"
import { createTestModelFactory } from "@/game/render/model-test-helper"
import { QUALITY } from "@/game/render/quality"
import type { Renderer } from "@/game/render/renderer"
import { CameraManager } from "@/game/render/camera-manager"
import { SceneManager } from "@/game/render/scene-manager"
import { createBoxWorld } from "@/game/systems/player/player-test-world"

let pipeline: Awaited<ReturnType<typeof createTestModelFactory>>

beforeAll(async () => {
  pipeline = await createTestModelFactory()
})

afterAll(() => {
  pipeline.assetManager.dispose()
})

/** A game drawn through a renderer that only counts the programs it is asked to build. */
function createRenderingGame() {
  const sceneManager = new SceneManager()
  const cameraManager = new CameraManager()
  const compileAsync = vi.fn(() => Promise.resolve())
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    // Partial stub: only what the views read of the renderer.
    renderer: {
      scene: sceneManager.scene,
      webgl: { compileAsync },
    } as unknown as Renderer,
    sceneManager,
    cameraManager,
    assetManager: pipeline.assetManager,
    modelFactory: pipeline.modelFactory,
    loadout: ["rifle"],
    world: createBoxWorld(),
  })
  return { game, sceneManager, cameraManager, compileAsync }
}

const pointLights = (sceneManager: SceneManager) => {
  const lights: THREE.PointLight[] = []
  sceneManager.scene.traverse((node) => {
    if (node instanceof THREE.PointLight) lights.push(node)
  })
  return lights
}

/** Lets the warm-up the start of the run queued run. */
const nextTick = () => new Promise<void>((resolve) => queueMicrotask(resolve))

/** The models of the soldier and the weapon take their time, the first time. */
const MINUTE = 60_000

describe("RunViews", () => {
  it(
    "builds the programs of the run once it stands, and again once the soldier and the weapon have landed",
    async () => {
      const { game, sceneManager, cameraManager, compileAsync } = createRenderingGame()
      // Outside a run, nothing is built.
      game.views.warmUp()
      expect(compileAsync).not.toHaveBeenCalled()

      game.startRun()
      // The start of the run stands the lights of the arrival after the views: compiled at once, every program would be built again.
      expect(compileAsync).not.toHaveBeenCalled()

      await nextTick()
      expect(compileAsync).toHaveBeenCalledTimes(1)
      expect(compileAsync).toHaveBeenLastCalledWith(sceneManager.scene, cameraManager.camera)

      await vi.waitFor(() => expect(compileAsync).toHaveBeenCalledTimes(2), { timeout: MINUTE })
      expect(compileAsync).toHaveBeenLastCalledWith(sceneManager.scene, cameraManager.camera)

      // Outside a run, nothing is built.
      game.endRun()
      game.views.warmUp()
      expect(compileAsync).toHaveBeenCalledTimes(2)
      game.dispose()
    },
    MINUTE,
  )

  it("stands no point light without the quality's, and tells the views and the arrival of a change", async () => {
    const { game, sceneManager, compileAsync } = createRenderingGame()
    game.quality = QUALITY.medium
    game.startRun()
    await vi.waitFor(() => expect(compileAsync).toHaveBeenCalledTimes(2), { timeout: MINUTE })
    expect(pointLights(sceneManager)).toHaveLength(0)

    const arrival = { setQuality: vi.fn(), dispose: vi.fn() }
    game.arrival.view = arrival as unknown as DropView

    game.views.setQuality(QUALITY.high)
    // The three lamps of the stations, dark until a break.
    expect(pointLights(sceneManager)).toHaveLength(3)
    expect(arrival.setQuality).toHaveBeenCalledWith(QUALITY.high)
    // A light come into the scene, every shader is built again: warmed at once.
    expect(compileAsync).toHaveBeenCalledTimes(3)

    game.views.setQuality(QUALITY.high)
    expect(pointLights(sceneManager)).toHaveLength(3)
    expect(compileAsync).toHaveBeenCalledTimes(4)

    game.views.setQuality(QUALITY.low)
    expect(pointLights(sceneManager)).toHaveLength(0)
    expect(arrival.setQuality).toHaveBeenLastCalledWith(QUALITY.low)
    game.dispose()
  })
})
