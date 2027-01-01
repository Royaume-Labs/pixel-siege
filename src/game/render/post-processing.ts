/*
 * The image of the game through the composer: drawn on a target of half
 * floats with as many samples as the quality asks, a light bloom over what
 * shines, then the tone mapping of the film and the colours of the screen.
 * The passes read the renderer as it is set: the tone mapping stays its.
 */
import * as THREE from "three"
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js"
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js"
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js"

/** Strength, radius and threshold of the bloom: what shines past a value of one alone spreads. */
const BLOOM = Object.freeze({ strength: 0.42, radius: 0.55, threshold: 1 })

export interface PostLook {
  /** Whether the bloom stands in the chain. */
  bloom: boolean
  /** Samples of the target the scene is drawn to; 0 for a plain target. */
  samples: number
}

export class PostProcessing {
  readonly #composer: EffectComposer
  readonly #scene: RenderPass
  readonly #bloom: UnrealBloomPass
  readonly #output: OutputPass
  /** The viewport the image is composed for, in CSS pixels: the last the renderer or a resize gave. */
  readonly #size = { width: 1, height: 1 }

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, look: PostLook) {
    // The composer takes the pixel ratio of the renderer as it stands.
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: look.samples })
    this.#composer = new EffectComposer(renderer, target)
    this.#scene = new RenderPass(scene, new THREE.PerspectiveCamera())
    this.#bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), BLOOM.strength, BLOOM.radius, BLOOM.threshold)
    this.#bloom.enabled = look.bloom
    this.#output = new OutputPass()
    this.#composer.addPass(this.#scene)
    this.#composer.addPass(this.#bloom)
    this.#composer.addPass(this.#output)

    // A target handed to the composer is taken for its whole size. A quality applied to a run under way stands a new
    // composer up, and no resize follows: the viewport of the renderer sizes it here, or the scene is composed into one pixel.
    const size = renderer.getSize(new THREE.Vector2())
    this.setSize(size.width, size.height)
  }

  /** The viewport the image is composed for, in CSS pixels. */
  get size(): Readonly<{
    width: number
    height: number
  }> {
    return this.#size
  }

  /** The size of the viewport, in CSS pixels: the pixel ratio of the renderer is applied on top. */
  setSize(width: number, height: number) {
    this.#size.width = width
    this.#size.height = height
    this.#composer.setSize(width, height)
  }

  /** The ratio the renderer draws at, changed by the quality or by the frames: the targets follow. */
  setPixelRatio(ratio: number) {
    this.#composer.setPixelRatio(ratio)
  }

  render(camera: THREE.Camera) {
    this.#scene.camera = camera
    this.#composer.render()
  }

  dispose() {
    this.#composer.dispose()
    this.#scene.dispose()
    this.#bloom.dispose()
    this.#output.dispose()
  }
}
