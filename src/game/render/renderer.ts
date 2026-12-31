import type { SkyTarget } from "@/game/render/sky-view"
import * as THREE from "three"
import { readGpu } from "@/game/render/gpu-tier"
import { QUALITY, type Quality } from "@/game/render/quality"
import type { RendererTheme } from "@/game/render/theme"
import { SceneManager } from "@/game/render/scene-manager"

const WEBGL_OPTIONS = Object.freeze({ antialias: false, powerPreference: "high-performance" as const })

const FOG_COLOR = 0x000000
const FOG_DENSITY = 0.009

const HEMI_SKY_COLOR = 0xffffff
const HEMI_GROUND_COLOR = 0x332244
const HEMI_INTENSITY = 0.9

const SUN_COLOR = 0xffffff
const SUN_INTENSITY = 1.8
const SUN_POSITION = Object.freeze({ x: 40, y: 80, z: 25 })

/** The resolution follows the machine in the auto quality: under this frame time it goes down, far under it goes back up. */
const SLOW_FRAME_MS = 20
const FAST_FRAME_MS = 11
/** Every window of this length, the frames of the window are judged. */
const WINDOW_MS = 2000
/** The resolution moves by this share at a time, between these bounds. */
const SCALE_STEP = 0.15
const SCALE_MIN = 0.5
const SCALE_MAX = 1
/** A frame longer than that was a pause, not a slow frame: the tab was hidden. */
const PAUSE_MS = 250

/** Clamp a device pixel ratio to what a screen can show and a frame can afford. */
export const clampPixelRatio = (pixelRatio: number) => {
  const value = Number.isFinite(pixelRatio) && pixelRatio > 0 ? pixelRatio : 1
  return Math.min(value, QUALITY.high.pixelRatio)
}

const defaultPixelRatio = () => {
  return typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1
}

const defaultCreateWebGLRenderer = (options: THREE.WebGLRendererParameters) => {
  return new THREE.WebGLRenderer(options)
}

/** The part of `THREE.WebGLRenderer` this class drives. */
export interface WebGLRendererLike extends NonNullable<SkyTarget["webgl"]> {
  outputColorSpace?: string
  getContext?(): WebGLRenderingContext | WebGL2RenderingContext | null
  setPixelRatio(pixelRatio: number): void
  setSize(width: number, height: number, updateStyle?: boolean): void
  render(scene: THREE.Scene, camera: THREE.Camera): void
  /** Compiles the programs of a scene before its first frame, over a few frames. */
  compileAsync?(scene: THREE.Scene, camera: THREE.Camera): Promise<unknown>
  dispose?(): void
  forceContextLoss?(): void
}

export interface RendererOptions {
  canvas?: HTMLCanvasElement | null
  width?: number
  height?: number
  pixelRatio?: number
  /** Clock in milliseconds, overridden by tests. */
  now?: () => number
  /** External scene manager; when omitted the renderer creates and owns its own. */
  sceneManager?: SceneManager
  /** Factory override used by tests, since WebGL is unavailable in Node. */
  createWebGLRenderer?: (options: THREE.WebGLRendererParameters) => WebGLRendererLike
}

/** A renderer of the page that Three.js draws with, as its release needs it. */
export interface PageRendererLike {
  dispose?(): void
  forceContextLoss?(): void
  getContext?(): { isContextLost(): boolean } | null
}

/**
 * The renderer that draws on each canvas. React runs each effect twice in
 * development, so one canvas is given to two renderers: the first one out
 * must not lose the context under the second.
 */
const drawing = new WeakMap<HTMLCanvasElement, object>()

/** A canvas that left the page before a preview was asked for: said to the caller, not thrown by Three.js. */
export const NO_CANVAS = "No canvas to draw the soldier on"

/** Say that `renderer` draws on `canvas` from now on. */
export const claimCanvas = (canvas: HTMLCanvasElement, renderer: object): void => {
  drawing.set(canvas, renderer)
}

/**
 * Give the WebGL context of a canvas back to the browser at once, instead of
 * after the canvas is collected: each context the page keeps is one the game
 * may need. Nothing happens when a later renderer took the canvas, when the
 * canvas is still on the page (React runs each effect twice in development,
 * and a hot reload re-runs them: the next renderer takes the context as it
 * is, where a lost one would never come back), or when the context is
 * already lost.
 */
export const releaseContext = (canvas: HTMLCanvasElement, renderer: PageRendererLike): void => {
  if (drawing.get(canvas) !== renderer) return

  drawing.delete(canvas)

  if (canvas.isConnected || renderer.getContext?.()?.isContextLost()) return

  renderer.forceContextLoss?.()
}

/** Give a renderer of the page back: what Three.js holds of it, then its context. */
export const releaseRenderer = (canvas: HTMLCanvasElement, renderer: PageRendererLike): void => {
  renderer.dispose?.()
  releaseContext(canvas, renderer)
}

/** Theme values the renderer applies (from `data/themes.ts`). */
/**
 * Three.js rendering infrastructure.
 *
 * Owns the WebGL renderer, the root scene link, the fog and the lights. It
 * exposes an explicit `render(camera)` call and never runs gameplay logic,
 * never updates entities and never reads input. The quality it is given says
 * the resolution and the shadows; in the auto quality, the resolution also
 * follows the frames the machine really draws.
 */
export class Renderer {
  declare ownsSceneManager: boolean
  declare disposed: boolean
  declare now: () => number
  declare shadowTime: number
  declare sceneManager: SceneManager
  declare sunLight: THREE.DirectionalLight
  declare hemisphereLight: THREE.HemisphereLight
  declare fog: THREE.FogExp2
  declare scene: THREE.Scene
  declare webgl: WebGLRendererLike
  /** The canvas given to the renderer, which it may hand back. */
  #canvas: HTMLCanvasElement | null
  /** What the quality asks: set by `setQuality`. */
  declare quality: Quality
  /** The pixel ratio of the screen, as given: the quality and the frames scale it. */
  declare devicePixelRatio: number
  /** Whether the resolution follows the frames: the auto quality, with no cap on the frames. */
  adaptive = false
  #scale = SCALE_MAX
  #lastFrame: number | null = null
  #window = { from: 0, frames: 0, total: 0, fast: 0 }

  constructor({
    canvas = null,
    width = 1,
    height = 1,
    pixelRatio = defaultPixelRatio(),
    sceneManager,
    createWebGLRenderer = defaultCreateWebGLRenderer,
    now = () => performance.now(),
  }: RendererOptions = {}) {
    this.ownsSceneManager = !sceneManager
    this.sceneManager = sceneManager ?? new SceneManager()
    this.scene = this.sceneManager.scene

    this.#canvas = canvas
    this.webgl = createWebGLRenderer(canvas ? { canvas, ...WEBGL_OPTIONS } : { ...WEBGL_OPTIONS })
    if (canvas) claimCanvas(canvas, this.webgl)
    this.quality = QUALITY.high
    this.devicePixelRatio = pixelRatio
    this.webgl.setPixelRatio(clampPixelRatio(pixelRatio))
    this.webgl.setSize(width, height, false)
    this.webgl.outputColorSpace = THREE.SRGBColorSpace

    this.fog = new THREE.FogExp2(FOG_COLOR, FOG_DENSITY)
    this.scene.fog = this.fog

    this.hemisphereLight = new THREE.HemisphereLight(HEMI_SKY_COLOR, HEMI_GROUND_COLOR, HEMI_INTENSITY)
    this.sunLight = new THREE.DirectionalLight(SUN_COLOR, SUN_INTENSITY)
    this.sunLight.position.set(SUN_POSITION.x, SUN_POSITION.y, SUN_POSITION.z)
    this.sceneManager.add(this.hemisphereLight)
    this.sceneManager.add(this.sunLight)

    this.now = now
    this.shadowTime = -Infinity
    this.disposed = false
  }

  /** Whether the sun casts a shadow at all, as the quality says. */
  get shadows() {
    return this.quality.shadowMapSize > 0
  }

  /** Half side of the shadow map, as the quality says: the sky gives it to the sun. */
  get shadowMapSize() {
    return this.quality.shadowMapSize
  }

  /** Shortest time between two redraws of the shadows, as the quality says. */
  get shadowInterval() {
    return this.quality.shadowInterval
  }

  /** How far the kingdom is drawn, as the quality says: the sky thickens the fog to hide where it stops. */
  get drawDistance() {
    return this.quality.drawDistance
  }

  /** The pixel ratio really drawn: the one of the screen, capped by the quality, scaled to the frames. */
  get pixelRatio() {
    const asked = Number.isFinite(this.devicePixelRatio) && this.devicePixelRatio > 0 ? this.devicePixelRatio * this.#scale : 1
    return Math.min(asked, this.quality.pixelRatio)
  }

  /** What the context of the game says of its machine. */
  gpu(cores = 8) {
    return readGpu(this.webgl.getContext?.() ?? null, cores)
  }

  /**
   * Render one frame of the root scene through the given camera.
   *
   * @param camera Camera or `CameraManager` exposing one.
   */
  render(camera: THREE.Camera | { camera: THREE.Camera }) {
    this.#assertNotDisposed()
    const target = (camera as { camera?: THREE.Camera })?.camera ?? (camera as THREE.Camera)

    if (!target) {
      throw new TypeError("Renderer.render requires a camera")
    }
    // The sky turns shadows on once; a quality without them turns them back off.
    if (!this.shadows) this.sunLight.castShadow = false
    this.#scheduleShadows()
    if (this.adaptive) this.#followFrames()
    this.webgl.render(this.scene, target)
  }

  /** Apply a quality: what it asks of the resolution and of the shadows. */
  setQuality(quality: Quality, pixelRatio = this.devicePixelRatio) {
    this.#assertNotDisposed()
    this.quality = quality
    this.devicePixelRatio = pixelRatio
    // The frames have their word again from the start.
    this.#scale = SCALE_MAX
    this.#applyPixelRatio()
    if (!this.shadows) this.sunLight.castShadow = false
    else if (this.sunLight.shadow.map) {
      // The map of another size is worth nothing: the sky sizes the next one.
      this.sunLight.shadow.map.dispose()
      this.sunLight.shadow.map = null
    }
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
      throw new RangeError("Renderer viewport dimensions must be positive")
    }

    if (pixelRatio !== undefined) this.devicePixelRatio = pixelRatio
    this.#applyPixelRatio()
    this.webgl.setSize(width, height, false)
  }

  /** Apply a theme to the background, the fog and the lights. */
  applyTheme(theme: RendererTheme) {
    this.#assertNotDisposed()

    if (!theme) {
      throw new TypeError("Renderer.applyTheme requires a theme definition")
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
   * Give the WebGL context of the canvas back to the browser at once: for
   * the canvas of a preview, which is leaving. The canvas of the game may
   * be taken back by a later renderer, and a lost context cannot be.
   */
  loseContext() {
    if (this.#canvas) releaseContext(this.#canvas, this.webgl)
    else this.webgl.forceContextLoss?.()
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

  #applyPixelRatio() {
    this.webgl.setPixelRatio(this.pixelRatio)
  }

  /**
   * The resolution follows the frames: a window of frames slower than
   * `SLOW_FRAME_MS` brings the resolution down a step, three windows in a
   * row faster than `FAST_FRAME_MS` take it back up one. A machine that
   * keeps up is left alone, whatever its resolution.
   */
  #followFrames() {
    const time = this.now()
    const last = this.#lastFrame
    this.#lastFrame = time

    if (last === null) return

    const frame = time - last
    // A pause is no frame: the window goes on from here.
    if (frame > PAUSE_MS) return

    const window = this.#window

    if (time - window.from > WINDOW_MS) {
      const mean = window.frames ? window.total / window.frames : 0

      if (mean > SLOW_FRAME_MS) {
        this.#scale = Math.max(SCALE_MIN, this.#scale - SCALE_STEP)
        this.#applyPixelRatio()
        window.fast = 0
      } else if (mean && mean < FAST_FRAME_MS) {
        // Only a machine with room to spare, for a while, gets more to draw.
        if (++window.fast >= 3 && this.#scale < SCALE_MAX) {
          this.#scale = Math.min(SCALE_MAX, this.#scale + SCALE_STEP)
          this.#applyPixelRatio()
          window.fast = 0
        }
      } else window.fast = 0

      window.from = time
      window.frames = 0
      window.total = 0
    }

    window.frames++
    window.total += frame
  }

  /** Ask for a new shadow map only when the last one is old enough. */
  #scheduleShadows() {
    const { shadowMap } = this.webgl

    if (!shadowMap?.enabled) return

    shadowMap.autoUpdate = false
    const time = this.now()

    if (time - this.shadowTime < this.shadowInterval) return

    this.shadowTime = time
    shadowMap.needsUpdate = true
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error("Cannot use a disposed renderer")
    }
  }
}
