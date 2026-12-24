import type { SkyTarget } from './sky-view.ts'
import * as THREE from 'three'
import { SceneManager } from './scene-manager.ts'

/**
 * Legacy maximum device pixel ratio applied to the WebGL renderer.
 */
export const MAX_PIXEL_RATIO = 1.5

const WEBGL_OPTIONS = Object.freeze({
  antialias: false,
  powerPreference: 'high-performance' as const,
})

const FOG_COLOR = 0x000000
const FOG_DENSITY = 0.009

const HEMI_SKY_COLOR = 0xffffff
const HEMI_GROUND_COLOR = 0x332244
const HEMI_INTENSITY = 0.9

const SUN_COLOR = 0xffffff
const SUN_INTENSITY = 1.8
const SUN_POSITION = Object.freeze({ x: 40, y: 80, z: 25 })

/**
 * Clamp a device pixel ratio to the legacy maximum of 1.5.
 */
export function clampPixelRatio(pixelRatio: number): number {
  const value = Number.isFinite(pixelRatio) && pixelRatio > 0 ? pixelRatio : 1
  return Math.min(value, MAX_PIXEL_RATIO)
}

function defaultPixelRatio() {
  return typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
}

function defaultCreateWebGLRenderer(options: THREE.WebGLRendererParameters) {
  return new THREE.WebGLRenderer(options)
}

/** The part of `THREE.WebGLRenderer` this class drives. */
export interface WebGLRendererLike extends NonNullable<SkyTarget['webgl']> {
  outputColorSpace?: string
  setPixelRatio(pixelRatio: number): void
  setSize(width: number, height: number, updateStyle?: boolean): void
  render(scene: THREE.Scene, camera: THREE.Camera): void
  dispose?(): void
}

export interface RendererOptions {
  canvas?: HTMLCanvasElement | null
  width?: number
  height?: number
  pixelRatio?: number
  /** External scene manager; when omitted the renderer creates and owns its own. */
  sceneManager?: SceneManager
  /** Factory override used by tests, since WebGL is unavailable in Node. */
  createWebGLRenderer?: (
    options: THREE.WebGLRendererParameters,
  ) => WebGLRendererLike
}

/** Theme values the renderer applies (from `data/themes.ts`). */
export interface RendererTheme {
  sky: number
  fog: number
  fogD: number
  sun: number
  sunI: number
  hemi: number
}

/**
 * Three.js rendering infrastructure.
 *
 * Owns the WebGL renderer, the root scene link, the fog and the lights. It
 * exposes an explicit `render(camera)` call and never runs gameplay logic,
 * never updates entities and never reads input.
 */
export class Renderer {
  declare ownsSceneManager: boolean
  declare disposed: boolean
  declare shadows: boolean
  declare sceneManager: SceneManager
  declare sunLight: THREE.DirectionalLight
  declare hemisphereLight: THREE.HemisphereLight
  declare fog: THREE.FogExp2
  declare scene: THREE.Scene
  declare webgl: WebGLRendererLike
  constructor({
    canvas = null,
    width = 1,
    height = 1,
    pixelRatio = defaultPixelRatio(),
    sceneManager,
    createWebGLRenderer = defaultCreateWebGLRenderer,
  }: RendererOptions = {}) {
    this.ownsSceneManager = !sceneManager
    this.sceneManager = sceneManager ?? new SceneManager()
    this.scene = this.sceneManager.scene

    this.webgl = createWebGLRenderer(
      canvas ? { canvas, ...WEBGL_OPTIONS } : { ...WEBGL_OPTIONS },
    )
    this.webgl.setPixelRatio(clampPixelRatio(pixelRatio))
    this.webgl.setSize(width, height, false)
    this.webgl.outputColorSpace = THREE.SRGBColorSpace

    this.fog = new THREE.FogExp2(FOG_COLOR, FOG_DENSITY)
    this.scene.fog = this.fog

    this.hemisphereLight = new THREE.HemisphereLight(
      HEMI_SKY_COLOR,
      HEMI_GROUND_COLOR,
      HEMI_INTENSITY,
    )
    this.sunLight = new THREE.DirectionalLight(SUN_COLOR, SUN_INTENSITY)
    this.sunLight.position.set(SUN_POSITION.x, SUN_POSITION.y, SUN_POSITION.z)
    this.sceneManager.add(this.hemisphereLight)
    this.sceneManager.add(this.sunLight)

    this.shadows = true
    this.disposed = false
  }

  /**
   * Render one frame of the root scene through the given camera.
   *
   * @param camera Camera or `CameraManager` exposing one.
   */
  render(camera: THREE.Camera | { camera: THREE.Camera }) {
    this.#assertNotDisposed()
    const target =
      (camera as { camera?: THREE.Camera })?.camera ?? (camera as THREE.Camera)
    if (!target) {
      throw new TypeError('Renderer.render requires a camera')
    }
    // The sky turns shadows on once; the low quality turns them back off.
    if (!this.shadows) this.sunLight.castShadow = false
    this.webgl.render(this.scene, target)
  }

  /** Cap the pixel ratio and switch the sun shadows. */
  setQuality(pixelRatio: number, shadows: boolean) {
    this.#assertNotDisposed()
    this.webgl.setPixelRatio(clampPixelRatio(pixelRatio))
    if (shadows && !this.shadows) this.sunLight.castShadow = true
    this.shadows = shadows
  }

  /**
   * Apply a viewport resize. The pixel ratio is only updated when provided.
   *
   * @param width Positive viewport width.
   * @param height Positive viewport height.
   * @param [pixelRatio]
   */
  resize(width: number, height: number, pixelRatio?: number) {
    this.#assertNotDisposed()
    if (!(width > 0) || !(height > 0)) {
      throw new RangeError('Renderer viewport dimensions must be positive')
    }
    if (pixelRatio !== undefined) {
      this.webgl.setPixelRatio(clampPixelRatio(pixelRatio))
    }
    this.webgl.setSize(width, height, false)
  }

  /**
   * Apply a theme definition (from `data/themes.ts`) to the background, the
   * fog and the lights, preserving the legacy `applyTheme` values.
   */
  applyTheme(theme: RendererTheme) {
    this.#assertNotDisposed()
    if (!theme) {
      throw new TypeError('Renderer.applyTheme requires a theme definition')
    }

    this.scene.background = new THREE.Color(theme.sky)
    this.fog.color.setHex(theme.fog)
    this.fog.density = theme.fogD
    this.sunLight.color.setHex(theme.sun)
    this.sunLight.intensity = theme.sunI
    this.hemisphereLight.intensity = theme.hemi
    this.hemisphereLight.color.setHex(theme.sky)
    this.hemisphereLight.groundColor.setHex(theme.fog).multiplyScalar(0.5)
  }

  /**
   * Release WebGL resources and the lights owned by the renderer. Idempotent.
   */
  dispose() {
    if (this.disposed) return

    this.sceneManager.remove(this.hemisphereLight)
    this.sceneManager.remove(this.sunLight)
    this.scene.fog = null
    this.scene.background = null
    this.webgl.dispose?.()
    if (this.ownsSceneManager) {
      this.sceneManager.dispose()
    }
    this.disposed = true
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed renderer')
    }
  }
}
