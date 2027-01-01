import * as THREE from "three"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

import { Game } from "@/game/core/game"
import type { DropView } from "@/game/render/drop-view"
import { createTestModelFactory } from "@/game/render/model-test-helper"
import { QUALITY } from "@/game/render/quality"
import { Renderer } from "@/game/render/renderer"
import { CameraManager } from "@/game/render/camera-manager"
import { SceneManager } from "@/game/render/scene-manager"
import type { MapView, MapViewSources } from "@/game/render/map-view"
import { createBoxWorld, createStubInput } from "@/game/systems/player/player-test-world"
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"
import { hudReport } from "@/game/run/hud-report"
import type { MapDraw, RunViews } from "@/game/run/run-views"
import { mapForMode } from "@/game/world/maps"
import { World } from "@/game/world/world"

let pipeline: Awaited<ReturnType<typeof createTestModelFactory>>

beforeAll(async () => {
  pipeline = await createTestModelFactory()
})

afterAll(() => {
  pipeline.assetManager.dispose()
})

/** A game drawn through a renderer that only counts the programs it is asked to build. */
const createRenderingGame = () => {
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

/** The models take their time, the first time. */
const MINUTE = 60_000

/** A drawing of a map a machine without a browser can stand: what it was asked is kept on it. */
const drawnMap = () => {
  const view = {
    group: new THREE.Group(),
    fog: new THREE.FogExp2(0x35303c, 0.00052),
    far: 5200,
    exposure: 1.15,
    drawsFixtures: true,
    /** What it was last asked: how far it is drawn, the size of its shadows, how far it is freed. */
    asked: { reach: 0, shadows: -1, freed: -1 },
    /** The sources it was made from. */
    sources: null as MapViewSources | null,
    disposed: false,
    update: () => {},
    setDrawDistance: (scale: number) => {
      view.asked.reach = scale
    },
    setShadows: (size: number) => {
      view.asked.shadows = size
    },
    liberate: (share: number) => {
      view.asked.freed = share
    },
    dispose: () => {
      view.disposed = true
      view.group.removeFromParent()
    },
  }
  return view
}

/** The shooting range of the drawn map: its lever within two metres of (10, 0), every target worth 20. */
const drawnRange = () => {
  const range = {
    raised: false,
    score: 0,
    canUse: (x: number, z: number) => Math.hypot(x - 10, z) < 2,
    toggle: vi.fn(() => {
      range.raised = !range.raised
    }),
    shoot: vi.fn(() => 20),
  }
  return range
}

/** A game on the real map, through a real `Renderer` on a device that draws nothing. `draw` says how its map is drawn. */
const createMapGame = (draw: MapDraw) => {
  const sceneManager = new SceneManager()
  const cameraManager = new CameraManager()
  const renderer = new Renderer({
    sceneManager,
    test: {
      createWebGLRenderer: () => ({ setPixelRatio: vi.fn(), setSize: vi.fn(), render: vi.fn(), dispose: vi.fn() }),
    },
  })
  const input = createStubInput()
  input.consumeWeaponSlot = () => null
  input.consumeWheelSteps = () => 0
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    // A canvas in name: the game then loads what a drawn run is made of; nothing draws on it, and nothing sounds.
    canvas: {} as HTMLCanvasElement,
    input,
    sound: null,
    renderer,
    sceneManager,
    cameraManager,
    assetManager: pipeline.assetManager,
    modelFactory: pipeline.modelFactory,
    loadout: ["rifle"],
    world: new World({ generator: mapForMode("operation-royaume") }),
    mapDraw: draw,
  })
  return {
    game,
    sceneManager,
    cameraManager,
    renderer,
    views: game.views as RunViews,
  }
}

/** A drawing that waits to be told before its map stands. */
const heldMap = () => {
  const view = drawnMap()
  let release: (view: MapView) => void = () => {}
  const draw: MapDraw = () => (sources) => {
    view.sources = sources
    return new Promise<MapView>((resolve) => {
      release = resolve
    })
  }

  return {
    view,
    draw,
    release: () => release(view),
  }
}

describe("RunViews", () => {
  it("stands no point light without the quality's, and tells the views and the arrival of a change", async () => {
    const { game, sceneManager, compileAsync } = createRenderingGame()
    game.quality = QUALITY.medium
    game.startRun()
    await vi.waitFor(() => expect(compileAsync).toHaveBeenCalledTimes(2), { timeout: MINUTE })
    expect(pointLights(sceneManager)).toHaveLength(0)

    const arrival = { setQuality: vi.fn(), dispose: vi.fn() }
    game.arrival.view = arrival as unknown as DropView

    game.views.setQuality(QUALITY.high)
    // The four lamps of the stations, dark until a break.
    expect(pointLights(sceneManager)).toHaveLength(4)
    expect(arrival.setQuality).toHaveBeenCalledWith(QUALITY.high)
    // A light come into the scene, every shader is built again: warmed at once.
    expect(compileAsync).toHaveBeenCalledTimes(3)

    game.views.setQuality(QUALITY.high)
    expect(pointLights(sceneManager)).toHaveLength(4)
    expect(compileAsync).toHaveBeenCalledTimes(4)

    game.views.setQuality(QUALITY.low)
    expect(pointLights(sceneManager)).toHaveLength(0)
    expect(arrival.setQuality).toHaveBeenLastCalledWith(QUALITY.low)
    game.dispose()
  })
})

describe("the map of a run", () => {
  it("has the two lights of the renderer step aside for the run, and nothing of the composer before it stands", async () => {
    const { game, renderer } = createMapGame(heldMap().draw)

    game.startRun()
    expect(renderer.scene.children).not.toContain(renderer.sunLight)
    expect(renderer.scene.children).not.toContain(renderer.hemisphereLight)
    expect(game.views.worldShown).toBe(false)
    expect(renderer.post).toBe(false)

    // The run ends with its map never come: the lights of a sky by the hours are back for the next one.
    game.endRun()
    expect(renderer.scene.children).toContain(renderer.sunLight)
    expect(renderer.scene.children).toContain(renderer.hemisphereLight)
    expect(renderer.post).toBe(false)
    game.returnToMenu()
    game.dispose()
  })

  it("stands once drawn, through the composer with its fog and its film, and follows the quality of the run", async () => {
    const held = heldMap()
    const { game, sceneManager, cameraManager, renderer } = createMapGame(held.draw)

    game.startRun()
    expect(game.views.world).toBeNull()

    held.release()
    await game.views.worldReady

    // In the scene, with the look it was drawn with: the shadows the quality asked at the start.
    expect(game.views.world).toBe(held.view)
    expect(game.views.worldShown).toBe(true)
    expect(sceneManager.children).toContain(held.view.group)
    expect(renderer.post).toBe(true)
    expect(renderer.fog.density).toBe(held.view.fog.density)
    expect(renderer.webgl.toneMappingExposure).toBe(held.view.exposure)
    expect(cameraManager.camera.far).toBe(held.view.far)
    expect(held.view.sources?.shadows).toBe(QUALITY.high.shadowMapSize)
    expect(held.view.asked.reach).toBe(QUALITY.high.drawDistance)

    game.views.setQuality(QUALITY.low)
    expect(held.view.asked).toMatchObject({ reach: QUALITY.low.drawDistance, shadows: QUALITY.low.shadowMapSize })

    game.endRun()
    expect(held.view.disposed).toBe(true)
    expect(sceneManager.children).not.toContain(held.view.group)
    expect(renderer.post).toBe(false)
    expect(game.views.worldShown).toBe(false)
    game.returnToMenu()
    game.dispose()
  })

  it("shows nothing of a map that comes after the run left, and gives it back at once", async () => {
    const held = heldMap()
    const { game, sceneManager } = createMapGame(held.draw)

    game.startRun()
    game.endRun()

    held.release()
    await new Promise((resolve) => setTimeout(resolve, 20))

    expect(held.view.disposed).toBe(true)
    expect(sceneManager.children).not.toContain(held.view.group)
    expect(game.views.world).toBeNull()
    expect(game.views.worldShown).toBe(false)
    game.returnToMenu()
    game.dispose()
  })

  it("gives the shooting range its lever by the action key, a line on the interface, and the shots of the local player", async () => {
    const held = heldMap()
    const range = drawnRange()
    Object.assign(held.view, { range })
    const { game } = createMapGame(held.draw)

    game.startRun()
    held.release()
    await game.views.worldReady

    const player = game.player
    if (!player) throw new Error("No player in the run")
    expect(game.views.rangePrompt(player)).toBeNull()

    // By the lever: the interface says what the key will do, and the key does it.
    Object.assign(player.position, { x: 10, z: 0 })
    expect(game.views.rangePrompt(player)).toEqual({ raised: false, score: 0 })
    expect(hudReport(game).range).toEqual({ raised: false, score: 0 })
    expect(game.interaction.interact(player, INPUT_ACTIONS.INTERACT)?.id).toBe("range")
    expect([range.toggle.mock.calls.length, range.raised]).toEqual([1, true])
    expect(game.views.rangePrompt(player)).toEqual({ raised: true, score: 0 })

    // A shot of the local player goes down the range, from where it left to where it ended.
    expect(game.views.rangeShot({ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: -10 })).toBe(20)
    expect(range.shoot).toHaveBeenCalledWith(0, 1, 0, 0, 0, -1, 10)

    game.endRun()
    // The lever of a run that ended works no more.
    expect(game.interaction.interact(player, INPUT_ACTIONS.INTERACT)).toBeNull()
    game.returnToMenu()
    game.dispose()
  })

  it("tells of a map whose models cannot be read, throws nothing, and lets the run end", async () => {
    const { game, renderer } = createMapGame(() => async () => {
      throw new Error("The models of the map cannot be read")
    })

    game.startRun()
    await game.views.worldReady

    expect(game.views.worldLoadError).toBeInstanceOf(Error)
    expect((game.views.worldLoadError as Error).message).toBe("The models of the map cannot be read")
    expect(game.views.worldShown).toBe(false)
    expect(game.views.world).toBeNull()
    expect(renderer.post).toBe(false)

    game.endRun()
    game.returnToMenu()
    game.dispose()
  })
})
