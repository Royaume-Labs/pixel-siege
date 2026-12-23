import * as THREE from 'three'
import { SeededRandom } from '../core/rng.ts'

/**
 * Legacy weather particle count.
 */
export const WEATHER_PARTICLE_COUNT = 600

/**
 * Visual configuration of the five legacy weather variants.
 */
export const WEATHER_VARIANTS = Object.freeze({
  rain: Object.freeze({
    color: 0x9ff0ff,
    velocityY: -32,
    opacity: 0.5,
    size: 0.1,
    drift: 2,
  }),
  dust: Object.freeze({
    color: 0xe0c090,
    velocityY: -1.2,
    opacity: 0.34,
    size: 0.16,
    drift: 7,
  }),
  embers: Object.freeze({
    color: 0xff9a4a,
    velocityY: 2.5,
    opacity: 0.8,
    size: 0.14,
    drift: 3,
  }),
  snow: Object.freeze({
    color: 0xffffff,
    velocityY: -5,
    opacity: 0.85,
    size: 0.2,
    drift: 2,
  }),
  spores: Object.freeze({
    color: 0xa0ff3e,
    velocityY: 0.8,
    opacity: 0.6,
    size: 0.18,
    drift: 2,
  }),
})

/**
 * Fallback used for an unknown weather kind, as in the legacy `setWeather`.
 */
export const DEFAULT_WEATHER = Object.freeze({
  color: 0xffffff,
  velocityY: -4,
  opacity: 0.4,
  size: 0.14,
  drift: 2,
})

const INITIAL_RANGE_XZ = 40
const INITIAL_MAX_Y = 30
const RESPAWN_SPREAD = 36
const HORIZONTAL_BOUNDS = 38
const BELOW_CAMERA = 10
const ABOVE_CAMERA = 24
const VERTICAL_SPAN = 32
const WAVE_FREQUENCY = 0.7
const WAVE_AMPLITUDE = 0.6
const DRIFT_FACTOR = 0.25
const VISUAL_RANDOM_SEED = 0x3ea74e2f

export interface WeatherConfig {
  color: number
  velocityY: number
  opacity: number
  size: number
  drift: number
}

export interface WeatherRendererOptions {
  count?: number
  /** Visual random source in [0, 1). */
  random?: () => number
}

interface WeatherParticle {
  x: number
  y: number
  z: number
}

/**
 * Point-based weather rendering around the camera.
 *
 * Renders the five legacy variants (rain, dust, embers, snow, spores) as a
 * single preallocated `THREE.Points` cloud that follows the camera. It never
 * schedules weather or applies gameplay effects: gameplay decides which
 * weather is active, the renderer only displays it.
 */
export class WeatherRenderer {
  declare config: WeatherConfig
  declare material: THREE.PointsMaterial
  declare kind: string | null
  declare points: THREE.Points
  declare disposed: boolean
  declare time: number
  declare geometry: THREE.BufferGeometry
  declare particles: WeatherParticle[]
  declare count: number
  declare positions: Float32Array
  declare positionAttribute: THREE.BufferAttribute
  declare random: () => number
  constructor({
    count = WEATHER_PARTICLE_COUNT,
    random = new SeededRandom(VISUAL_RANDOM_SEED).next,
  }: WeatherRendererOptions = {}) {
    if (!Number.isInteger(count) || count <= 0) {
      throw new RangeError('Weather particle count must be a positive integer')
    }
    if (typeof random !== 'function') {
      throw new TypeError('Weather random source must be a function')
    }

    this.count = count
    this.random = random
    this.time = 0
    this.disposed = false

    this.positions = new Float32Array(count * 3)
    this.particles = []
    for (let i = 0; i < count; i++) {
      const particle = {
        x: this.#range(-INITIAL_RANGE_XZ, INITIAL_RANGE_XZ),
        y: this.#range(0, INITIAL_MAX_Y),
        z: this.#range(-INITIAL_RANGE_XZ, INITIAL_RANGE_XZ),
      }
      this.particles.push(particle)
      this.positions[i * 3] = particle.x
      this.positions[i * 3 + 1] = particle.y
      this.positions[i * 3 + 2] = particle.z
    }

    this.geometry = new THREE.BufferGeometry()
    this.positionAttribute = new THREE.BufferAttribute(this.positions, 3)
    this.positionAttribute.setUsage(THREE.DynamicDrawUsage)
    this.geometry.setAttribute('position', this.positionAttribute)

    this.material = new THREE.PointsMaterial({
      size: DEFAULT_WEATHER.size,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
    this.points = new THREE.Points(this.geometry, this.material)
    this.points.frustumCulled = false

    this.kind = null
    this.config = DEFAULT_WEATHER
    this.setWeather('dust')
  }

  /**
   * Select the displayed weather variant and update the point material.
   * Unknown kinds fall back to the default configuration, like the legacy
   * `setWeather`.
   *
   * @param kind One of the `WEATHER_VARIANTS` keys.
   */
  setWeather(kind: string) {
    this.#assertNotDisposed()
    const config = Object.hasOwn(WEATHER_VARIANTS, kind)
      ? WEATHER_VARIANTS[kind as keyof typeof WEATHER_VARIANTS]
      : DEFAULT_WEATHER
    this.kind = kind
    this.config = config
    this.material.color.setHex(config.color)
    this.material.opacity = config.opacity
    this.material.size = config.size
  }

  /**
   * Apply the weather of a theme definition (from `data/themes.js`).
   */
  applyTheme(theme: { weather: string }) {
    this.#assertNotDisposed()
    if (!theme || typeof theme.weather !== 'string') {
      throw new TypeError('WeatherRenderer.applyTheme requires a theme')
    }
    this.setWeather(theme.weather)
  }

  /**
   * Move particles and wrap them around the camera.
   *
   * @param dt Elapsed seconds.
   */
  update(
    dt: number,
    camera:
      | THREE.Camera
      | { camera: THREE.Camera }
      | { position: { x: number; y: number; z: number } },
  ) {
    this.#assertNotDisposed()
    const source = camera as
      | {
          camera?: THREE.Camera
          position?: { x: number; y: number; z: number }
        }
      | undefined
    const position = source?.camera?.position ?? source?.position
    if (!position) {
      throw new TypeError('WeatherRenderer.update requires a camera position')
    }

    this.time += dt
    const time = this.time
    const cx = position.x
    const cy = position.y
    const cz = position.z
    const { velocityY, drift } = this.config
    const positions = this.positionAttribute.array

    for (let i = 0; i < this.count; i++) {
      const particle = this.particles[i]
      particle.y += velocityY * dt
      particle.x +=
        (Math.sin(time * WAVE_FREQUENCY + i) * WAVE_AMPLITUDE +
          drift * DRIFT_FACTOR) *
        dt

      if (particle.y < cy - BELOW_CAMERA) {
        particle.y += VERTICAL_SPAN
        this.#respawnAroundCamera(particle, cx, cz)
      }
      if (particle.y > cy + ABOVE_CAMERA) {
        particle.y -= VERTICAL_SPAN
        this.#respawnAroundCamera(particle, cx, cz)
      }
      if (Math.abs(particle.x - cx) > HORIZONTAL_BOUNDS) {
        particle.x = cx + this.#range(-RESPAWN_SPREAD, RESPAWN_SPREAD)
      }
      if (Math.abs(particle.z - cz) > HORIZONTAL_BOUNDS) {
        particle.z = cz + this.#range(-RESPAWN_SPREAD, RESPAWN_SPREAD)
      }

      positions[i * 3] = particle.x
      positions[i * 3 + 1] = particle.y
      positions[i * 3 + 2] = particle.z
    }

    this.positionAttribute.needsUpdate = true
  }

  /**
   * Dispose the geometry and material and detach the points object.
   * Idempotent.
   */
  dispose() {
    if (this.disposed) return
    this.points.removeFromParent()
    this.geometry.dispose()
    this.material.dispose()
    this.disposed = true
  }

  #respawnAroundCamera(particle: WeatherParticle, cx: number, cz: number) {
    particle.x = cx + this.#range(-RESPAWN_SPREAD, RESPAWN_SPREAD)
    particle.z = cz + this.#range(-RESPAWN_SPREAD, RESPAWN_SPREAD)
  }

  #range(min: number, max: number) {
    return min + this.random() * (max - min)
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed weather renderer')
    }
  }
}
