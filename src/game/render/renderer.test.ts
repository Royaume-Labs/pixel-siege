import * as THREE from "three"
import { describe, expect, it, vi } from "vitest"
import { KINGDOM_THEME } from "@/game/render/theme"
import { CameraManager } from "@/game/render/camera-manager"
import { Renderer, claimCanvas, clampPixelRatio, releaseRenderer } from "@/game/render/renderer"
import { QUALITY } from "@/game/render/quality"
import { SceneManager } from "@/game/render/scene-manager"

function createFakeWebGL() {
  return {
    setPixelRatio: vi.fn(),
    setSize: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
    outputColorSpace: "",
  }
}

function createRenderer(overrides = {}) {
  const webgl = createFakeWebGL()
  const createWebGLRenderer = vi.fn((_options: THREE.WebGLRendererParameters) => webgl)
  const renderer = new Renderer({ createWebGLRenderer, ...overrides })
  return { renderer, webgl, createWebGLRenderer }
}

describe("Renderer", () => {
  it("creates and configures the WebGL renderer", () => {
    // Stand-in: the fake WebGL factory only forwards it.
    const canvas = { name: "canvas" } as unknown as HTMLCanvasElement
    const { renderer, webgl, createWebGLRenderer } = createRenderer({ canvas, width: 1280, height: 720, pixelRatio: 3 })

    expect(createWebGLRenderer).toHaveBeenCalledWith({ canvas, antialias: false, powerPreference: "high-performance" })
    expect(webgl.setPixelRatio).toHaveBeenCalledWith(1.5)
    expect(webgl.setSize).toHaveBeenCalledWith(1280, 720, false)
    expect(webgl.outputColorSpace).toBe(THREE.SRGBColorSpace)
    expect(renderer.scene).toBeInstanceOf(THREE.Scene)
  })

  it("lets Three.js create the canvas when none is provided", () => {
    const { createWebGLRenderer } = createRenderer()

    const options = createWebGLRenderer.mock.calls[0][0]
    expect(options).toEqual({ antialias: false, powerPreference: "high-performance" })
    expect(options).not.toHaveProperty("canvas")
  })

  it("clamps pixel ratios to the maximum of the highest quality", () => {
    expect(clampPixelRatio(2)).toBe(1.5)
    expect(clampPixelRatio(1.25)).toBe(1.25)
    expect(clampPixelRatio(0)).toBe(1)
    expect(clampPixelRatio(Number.NaN)).toBe(1)
    expect(clampPixelRatio(3)).toBe(QUALITY.high.pixelRatio)
  })

  it("draws at the quality it is given: the resolution, and the shadows or none", () => {
    const { renderer, webgl } = createRenderer({ pixelRatio: 2 })

    renderer.setQuality(QUALITY.medium, 2)
    expect(renderer.pixelRatio).toBe(1)
    expect(renderer.shadows).toBe(true)
    expect(renderer.shadowMapSize).toBe(1024)
    expect(renderer.shadowInterval).toBe(1000 / 30)

    renderer.setQuality(QUALITY.low, 2)
    expect(renderer.pixelRatio).toBe(0.6)
    expect(renderer.shadows).toBe(false)
    expect(renderer.sunLight.castShadow).toBe(false)
    expect(renderer.shadowMapSize).toBe(0)

    // The pixel ratio of a screen is never raised to please a quality.
    renderer.setQuality(QUALITY.high, 1)
    expect(renderer.pixelRatio).toBe(1)
  })

  it("reads the machine from its context", () => {
    const gl = {
      getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 0x9246 }),
      getParameter: () => "ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0)",
    }
    const { renderer } = createRenderer({
      createWebGLRenderer: () => ({
        ...createFakeWebGL(),
        getContext: () => gl,
      }),
    })

    expect(renderer.gpu(8)).toEqual({ renderer: "ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0)", tier: "medium" })
  })

  it("lets the resolution follow the frames in the auto quality: down when slow, up when fast", () => {
    let time = 0
    const { renderer, webgl } = createRenderer({
      pixelRatio: 1,
      now: () => time,
    })
    const draw = (frames: number, frameMs: number) => {
      for (let i = 0; i < frames; i++) {
        time += frameMs
        renderer.render({ isCamera: true } as never)
      }
    }

    renderer.setQuality(QUALITY.medium, 1)
    renderer.adaptive = true
    webgl.setPixelRatio.mockClear()
    // A window of slow frames: a step down each.
    draw(81, 25)
    expect(renderer.pixelRatio).toBeCloseTo(0.85)
    draw(81, 25)
    expect(renderer.pixelRatio).toBeCloseTo(0.7)

    // A machine with room to spare, for three windows each time, draws more again.
    draw(1700, 8)
    expect(renderer.pixelRatio).toBeCloseTo(1)
    // A frame is a pause, not a slow one: nothing moves.
    time += 10_000
    draw(10, 8)
    expect(renderer.pixelRatio).toBeCloseTo(1)
  })

  it("leaves the resolution alone where the frames are capped, or the quality chosen", () => {
    let time = 0
    const { renderer } = createRenderer({
      pixelRatio: 1,
      now: () => time,
    })
    renderer.setQuality(QUALITY.high, 1)

    for (let i = 0; i < 400; i++) {
      time += 40
      renderer.render({ isCamera: true } as never)
    }

    expect(renderer.pixelRatio).toBe(1)
  })

  it("configures the fog and lights", () => {
    const { renderer } = createRenderer()

    expect(renderer.scene.fog).toBeInstanceOf(THREE.FogExp2)
    expect(renderer.fog.density).toBe(0.009)
    expect(renderer.hemisphereLight).toBeInstanceOf(THREE.HemisphereLight)
    expect(renderer.hemisphereLight.intensity).toBe(0.9)
    expect(renderer.sunLight).toBeInstanceOf(THREE.DirectionalLight)
    expect(renderer.sunLight.intensity).toBe(1.8)
    expect(renderer.sunLight.position.toArray()).toEqual([40, 80, 25])
    expect(renderer.scene.children).toContain(renderer.hemisphereLight)
    expect(renderer.scene.children).toContain(renderer.sunLight)
  })

  it("applies a theme to background, fog and lights", () => {
    const { renderer } = createRenderer()
    const theme = KINGDOM_THEME

    renderer.applyTheme(theme)

    expect((renderer.scene.background as THREE.Color).getHex()).toBe(theme.sky)
    expect(renderer.fog.color.getHex()).toBe(theme.fog)
    expect(renderer.fog.density).toBe(theme.fogD)
    expect(renderer.sunLight.color.getHex()).toBe(theme.sun)
    expect(renderer.sunLight.intensity).toBe(theme.sunI)
    expect(renderer.hemisphereLight.intensity).toBe(theme.hemi)
    expect(renderer.hemisphereLight.color.getHex()).toBe(theme.sky)
    expect(renderer.hemisphereLight.groundColor.getHex()).toBe(new THREE.Color(theme.fog).multiplyScalar(0.5).getHex())
    // @ts-expect-error: deliberately invalid input
    expect(() => renderer.applyTheme(null)).toThrow(TypeError)
  })

  it("renders the scene with an explicit camera or camera manager", () => {
    const { renderer, webgl } = createRenderer()
    const cameraManager = new CameraManager()

    renderer.render(cameraManager)
    expect(webgl.render).toHaveBeenCalledWith(renderer.scene, cameraManager.camera)

    const camera = new THREE.PerspectiveCamera()
    renderer.render(camera)
    expect(webgl.render).toHaveBeenLastCalledWith(renderer.scene, camera)
    // @ts-expect-error: deliberately invalid input
    expect(() => renderer.render()).toThrow(TypeError)
  })

  it("manages viewport resizing and pixel ratio updates", () => {
    const { renderer, webgl } = createRenderer({ width: 800, height: 600 })

    renderer.resize(1024, 512)
    expect(webgl.setSize).toHaveBeenLastCalledWith(1024, 512, false)
    // The ratio of the screen stays the one given at the start.
    expect(webgl.setPixelRatio).toHaveBeenLastCalledWith(1)

    renderer.resize(1024, 512, 4)
    expect(webgl.setPixelRatio).toHaveBeenLastCalledWith(1.5)
    expect(() => renderer.resize(0, 512)).toThrow(RangeError)
  })

  it("disposes WebGL resources, lights and its own scene manager", () => {
    const { renderer, webgl } = createRenderer()
    const sceneManager = renderer.sceneManager

    renderer.dispose()
    renderer.dispose()

    expect(webgl.dispose).toHaveBeenCalledTimes(1)
    expect(renderer.scene.fog).toBeNull()
    expect(renderer.scene.background).toBeNull()
    expect(sceneManager.children).not.toContain(renderer.hemisphereLight)
    expect(sceneManager.children).not.toContain(renderer.sunLight)
    expect(renderer.disposed).toBe(true)
    expect(renderer.ownsSceneManager).toBe(true)
    expect(sceneManager.disposed).toBe(true)
    expect(() => renderer.render(new THREE.Camera())).toThrow("disposed")
  })

  it("gives the WebGL context back when asked to lose it", () => {
    const webgl = { ...createFakeWebGL(), forceContextLoss: vi.fn() }
    const renderer = new Renderer({ createWebGLRenderer: vi.fn(() => webgl) })

    renderer.loseContext()

    expect(webgl.forceContextLoss).toHaveBeenCalledTimes(1)
  })

  it("leaves a renderer without forceContextLoss alone", () => {
    const { renderer } = createRenderer()

    expect(() => renderer.loseContext()).not.toThrow()
  })

  it("keeps the context of a canvas a later renderer took, as React runs each effect twice", () => {
    const canvas = { isConnected: false } as unknown as HTMLCanvasElement
    const first = { dispose: vi.fn(), forceContextLoss: vi.fn() }
    const second = { dispose: vi.fn(), forceContextLoss: vi.fn() }

    claimCanvas(canvas, first)
    claimCanvas(canvas, second)
    releaseRenderer(canvas, first)

    expect(first.dispose).toHaveBeenCalledTimes(1)
    expect(first.forceContextLoss).not.toHaveBeenCalled()

    releaseRenderer(canvas, second)

    expect(second.forceContextLoss).toHaveBeenCalledTimes(1)
  })

  it("keeps a context while its canvas is on the page, and one already lost", () => {
    const page = { isConnected: true } as unknown as HTMLCanvasElement
    const shown = { dispose: vi.fn(), forceContextLoss: vi.fn() }
    claimCanvas(page, shown)
    releaseRenderer(page, shown)

    expect(shown.forceContextLoss).not.toHaveBeenCalled()

    const lost = {
      dispose: vi.fn(),
      forceContextLoss: vi.fn(),
      getContext: () => ({
        isContextLost: () => true,
      }),
    }
    releaseRenderer({ isConnected: false } as unknown as HTMLCanvasElement, lost)

    expect(lost.forceContextLoss).not.toHaveBeenCalled()
  })

  it("gives the game's context back when asked, unless a later renderer took its canvas", () => {
    const canvas = { isConnected: false } as unknown as HTMLCanvasElement
    const webgl = { ...createFakeWebGL(), forceContextLoss: vi.fn() }
    const renderer = new Renderer({ canvas, createWebGLRenderer: vi.fn(() => webgl) })

    renderer.loseContext()
    expect(webgl.forceContextLoss).toHaveBeenCalledTimes(1)

    const taken = { dispose: vi.fn(), forceContextLoss: vi.fn() }
    claimCanvas(canvas, taken)
    renderer.loseContext()
    expect(webgl.forceContextLoss).toHaveBeenCalledTimes(1)
    expect(taken.forceContextLoss).not.toHaveBeenCalled()
  })

  it("leaves an externally owned scene manager open on dispose", () => {
    const sceneManager = new SceneManager()
    const { renderer } = createRenderer({ sceneManager })

    renderer.dispose()

    expect(renderer.ownsSceneManager).toBe(false)
    expect(sceneManager.disposed).toBe(false)
    expect(sceneManager.children).toHaveLength(0)
  })

  it("redraws the sun shadows at most every other frame on a 144 Hz screen", () => {
    let time = 0
    const webgl = {
      ...createFakeWebGL(),
      shadowMap: { enabled: true, autoUpdate: true, needsUpdate: false },
    }
    let redraws = 0
    webgl.render = vi.fn(() => {
      if (webgl.shadowMap.needsUpdate) redraws++
      webgl.shadowMap.needsUpdate = false
    })
    const { renderer } = createRenderer({
      createWebGLRenderer: () => webgl,
      now: () => time,
    })

    for (let i = 0; i < 144; i++) {
      time = (i * 1000) / 144
      renderer.render({ isCamera: true } as never)
    }

    expect(webgl.shadowMap.autoUpdate).toBe(false)
    expect(redraws).toBe(72)
  })
})
