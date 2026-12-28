import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { KINGDOM_THEME } from '@/game/render/theme'
import { CameraManager } from '@/game/render/camera-manager'
import { Renderer, clampPixelRatio, MAX_PIXEL_RATIO } from '@/game/render/renderer'
import { SceneManager } from '@/game/render/scene-manager'

function createFakeWebGL() {
  return {
    setPixelRatio: vi.fn(),
    setSize: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
    outputColorSpace: '',
  }
}

function createRenderer(overrides = {}) {
  const webgl = createFakeWebGL()
  const createWebGLRenderer = vi.fn((_options: THREE.WebGLRendererParameters) => webgl)
  const renderer = new Renderer({ createWebGLRenderer, ...overrides })
  return { renderer, webgl, createWebGLRenderer }
}

describe('Renderer', () => {
  it('creates and configures the WebGL renderer', () => {
    // Stand-in: the fake WebGL factory only forwards it.
    const canvas = { name: 'canvas' } as unknown as HTMLCanvasElement
    const { renderer, webgl, createWebGLRenderer } = createRenderer({ canvas, width: 1280, height: 720, pixelRatio: 3 })

    expect(createWebGLRenderer).toHaveBeenCalledWith({ canvas, antialias: false, powerPreference: 'high-performance' })
    expect(webgl.setPixelRatio).toHaveBeenCalledWith(MAX_PIXEL_RATIO)
    expect(webgl.setSize).toHaveBeenCalledWith(1280, 720, false)
    expect(webgl.outputColorSpace).toBe(THREE.SRGBColorSpace)
    expect(renderer.scene).toBeInstanceOf(THREE.Scene)
  })

  it('lets Three.js create the canvas when none is provided', () => {
    const { createWebGLRenderer } = createRenderer()

    const options = createWebGLRenderer.mock.calls[0][0]
    expect(options).toEqual({ antialias: false, powerPreference: 'high-performance' })
    expect(options).not.toHaveProperty('canvas')
  })

  it('clamps pixel ratios to the maximum of 1.5', () => {
    expect(clampPixelRatio(2)).toBe(1.5)
    expect(clampPixelRatio(1.25)).toBe(1.25)
    expect(clampPixelRatio(0)).toBe(1)
    expect(clampPixelRatio(Number.NaN)).toBe(1)
    expect(MAX_PIXEL_RATIO).toBe(1.5)
  })

  it('configures the fog and lights', () => {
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

  it('applies a theme to background, fog and lights', () => {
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

  it('renders the scene with an explicit camera or camera manager', () => {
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

  it('manages viewport resizing and pixel ratio updates', () => {
    const { renderer, webgl } = createRenderer({ width: 800, height: 600 })

    renderer.resize(1024, 512)
    expect(webgl.setSize).toHaveBeenLastCalledWith(1024, 512, false)
    expect(webgl.setPixelRatio).toHaveBeenCalledTimes(1)

    renderer.resize(1024, 512, 4)
    expect(webgl.setPixelRatio).toHaveBeenLastCalledWith(1.5)
    expect(() => renderer.resize(0, 512)).toThrow(RangeError)
  })

  it('disposes WebGL resources, lights and its own scene manager', () => {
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
    expect(() => renderer.render(new THREE.Camera())).toThrow('disposed')
  })

  it('gives the WebGL context back when asked to lose it', () => {
    const webgl = { ...createFakeWebGL(), forceContextLoss: vi.fn() }
    const renderer = new Renderer({ createWebGLRenderer: vi.fn(() => webgl) })

    renderer.loseContext()

    expect(webgl.forceContextLoss).toHaveBeenCalledTimes(1)
  })

  it('leaves a renderer without forceContextLoss alone', () => {
    const { renderer } = createRenderer()

    expect(() => renderer.loseContext()).not.toThrow()
  })

  it('leaves an externally owned scene manager open on dispose', () => {
    const sceneManager = new SceneManager()
    const { renderer } = createRenderer({ sceneManager })

    renderer.dispose()

    expect(renderer.ownsSceneManager).toBe(false)
    expect(sceneManager.disposed).toBe(false)
    expect(sceneManager.children).toHaveLength(0)
  })

  it('redraws the sun shadows at most every other frame on a 144 Hz screen', () => {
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
