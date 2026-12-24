import * as THREE from 'three'
import { SeededRandom } from '../core/rng.ts'

/**
 * Legacy particle pool capacity.
 */
export const PARTICLE_POOL_CAPACITY = 1400

const PARTICLE_SIZE = 0.28
const PARTICLE_OPACITY = 0.95
const PARTICLE_HIDDEN_Y = -999
const PARTICLE_FLOOR_Y = 0.03
const PARTICLE_BOUNCE = -0.35
const PARTICLE_BOUNCE_FRICTION = 0.6
const DEFAULT_GRAVITY = 12
const TAU = Math.PI * 2
const VISUAL_RANDOM_SEED = 0x5eb1a7f3

export interface ParticlePoolOptions {
  capacity?: number
  /** Uniform point size of the material. */
  size?: number
  opacity?: number
  /** Visual random source in [0, 1). */
  random?: () => number
}

export interface Particle {
  life: number
  max: number
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  gravity: number
  drag: number
  color: number
  size: number
}

/**
 * Preallocated pool of point particles rendered as one `THREE.Points`.
 *
 * All buffers and particle records are allocated once in the constructor.
 * Spawning never allocates: particles are reused in a ring buffer exactly
 * like the legacy pool, and `update(dt)` updates the position and colour
 * attributes in place. Visual randomness uses its own seeded generator so the
 * gameplay RNG is never consumed.
 */
export class ParticlePool {
  declare disposed: boolean
  declare points: THREE.Points
  declare colorAttribute: THREE.BufferAttribute
  declare positionAttribute: THREE.BufferAttribute
  declare cursor: number
  declare colors: Float32Array
  declare positions: Float32Array
  declare material: THREE.PointsMaterial
  declare geometry: THREE.BufferGeometry
  declare particles: Particle[]
  declare capacity: number
  declare color: THREE.Color
  declare random: () => number
  constructor({
    capacity = PARTICLE_POOL_CAPACITY,
    size = PARTICLE_SIZE,
    opacity = PARTICLE_OPACITY,
    random = new SeededRandom(VISUAL_RANDOM_SEED).next,
  }: ParticlePoolOptions = {}) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new RangeError('Particle pool capacity must be a positive integer')
    }
    if (typeof random !== 'function') {
      throw new TypeError('Particle pool random source must be a function')
    }

    this.capacity = capacity
    this.random = random
    this.cursor = 0
    this.disposed = false

    this.positions = new Float32Array(capacity * 3)
    this.colors = new Float32Array(capacity * 3)
    for (let i = 0; i < capacity; i++) {
      this.positions[i * 3 + 1] = PARTICLE_HIDDEN_Y
    }

    this.geometry = new THREE.BufferGeometry()
    this.positionAttribute = new THREE.BufferAttribute(this.positions, 3)
    this.colorAttribute = new THREE.BufferAttribute(this.colors, 3)
    this.positionAttribute.setUsage(THREE.DynamicDrawUsage)
    this.colorAttribute.setUsage(THREE.DynamicDrawUsage)
    this.geometry.setAttribute('position', this.positionAttribute)
    this.geometry.setAttribute('color', this.colorAttribute)

    this.material = new THREE.PointsMaterial({
      size,
      vertexColors: true,
      sizeAttenuation: true,
      transparent: true,
      opacity,
      depthWrite: false,
    })
    this.points = new THREE.Points(this.geometry, this.material)
    this.points.frustumCulled = false

    this.particles = []
    for (let i = 0; i < capacity; i++) {
      this.particles.push({
        life: 0,
        max: 1,
        x: 0,
        y: PARTICLE_HIDDEN_Y,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 0,
        drag: 0,
        color: 0xffffff,
        size: 1,
      })
    }
    this.color = new THREE.Color()
  }

  /**
   * Number of particles that are currently alive.
   */
  get aliveCount(): number {
    let count = 0
    for (const particle of this.particles) {
      if (particle.life > 0) count++
    }
    return count
  }

  /**
   * Spawn one particle, overwriting the oldest slot when the pool is full.
   *
   * @param x
   * @param y
   * @param z
   * @param vx
   * @param vy
   * @param vz
   * @param life Lifetime in seconds.
   * @param color Hex colour.
   * @param [gravity] Downward acceleration, `0` for no gravity.
   * @param [drag] Exponential drag coefficient.
   * @param [size] Per-particle size metadata.
   */
  spawn(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    color: number,
    gravity: number = DEFAULT_GRAVITY,
    drag: number = 0,
    size: number = 1,
  ) {
    this.#assertNotDisposed()
    if (!(life > 0)) {
      throw new RangeError('Particle life must be positive')
    }

    const particle = this.particles[this.cursor]
    const index = this.cursor
    this.cursor = (this.cursor + 1) % this.capacity

    particle.x = x
    particle.y = y
    particle.z = z
    particle.vx = vx
    particle.vy = vy
    particle.vz = vz
    particle.life = life
    particle.max = life
    particle.gravity = gravity
    particle.drag = drag
    particle.color = color
    particle.size = size

    this.positions[index * 3] = x
    this.positions[index * 3 + 1] = y
    this.positions[index * 3 + 2] = z
    this.color.setHex(color)
    this.colors[index * 3] = this.color.r
    this.colors[index * 3 + 1] = this.color.g
    this.colors[index * 3 + 2] = this.color.b
    this.positionAttribute.needsUpdate = true
    this.colorAttribute.needsUpdate = true
  }

  /**
   * Spawn a burst of particles around a point, matching the legacy `burst`.
   *
   * @param x
   * @param y
   * @param z
   * @param count
   * @param color
   * @param speed
   * @param life
   * @param [gravity]
   */
  burst(
    x: number,
    y: number,
    z: number,
    count: number,
    color: number,
    speed: number,
    life: number,
    gravity: number = DEFAULT_GRAVITY,
  ) {
    this.#assertNotDisposed()
    for (let i = 0; i < count; i++) {
      const angle = this.random() * TAU
      const elevation = this.random() * Math.PI - Math.PI / 2
      const velocity = speed * (0.35 + this.random() * 0.85)
      this.spawn(
        x,
        y,
        z,
        Math.cos(angle) * Math.cos(elevation) * velocity,
        Math.sin(elevation) * velocity + speed * 0.35,
        Math.sin(angle) * Math.cos(elevation) * velocity,
        life * (0.6 + this.random() * 0.7),
        color,
        gravity,
        1.2,
      )
    }
  }

  /**
   * Advance every particle: lifetime, gravity, drag, movement and floor
   * bounce, then refresh the geometry buffers.
   *
   * @param dt Elapsed seconds.
   */
  update(dt: number) {
    this.#assertNotDisposed()
    const positionArray = this.positionAttribute.array
    const colorArray = this.colorAttribute.array

    for (let i = 0; i < this.capacity; i++) {
      const particle = this.particles[i]
      if (particle.life > 0) {
        particle.life -= dt
        particle.vy -= particle.gravity * dt
        if (particle.drag) {
          const damping = Math.exp(-particle.drag * dt)
          particle.vx *= damping
          particle.vz *= damping
        }
        particle.x += particle.vx * dt
        particle.y += particle.vy * dt
        particle.z += particle.vz * dt
        if (particle.y < PARTICLE_FLOOR_Y && particle.gravity > 0) {
          particle.y = PARTICLE_FLOOR_Y
          particle.vy *= PARTICLE_BOUNCE
          particle.vx *= PARTICLE_BOUNCE_FRICTION
          particle.vz *= PARTICLE_BOUNCE_FRICTION
        }

        positionArray[i * 3] = particle.x
        positionArray[i * 3 + 1] =
          particle.life > 0 ? particle.y : PARTICLE_HIDDEN_Y
        positionArray[i * 3 + 2] = particle.z

        this.color.setHex(particle.color)
        const fade = Math.min(Math.max(particle.life / particle.max, 0), 1)
        colorArray[i * 3] = this.color.r * fade
        colorArray[i * 3 + 1] = this.color.g * fade
        colorArray[i * 3 + 2] = this.color.b * fade
      } else {
        positionArray[i * 3 + 1] = PARTICLE_HIDDEN_Y
      }
    }

    this.positionAttribute.needsUpdate = true
    this.colorAttribute.needsUpdate = true
  }

  /**
   * Hide every particle and reset the ring cursor.
   */
  reset() {
    this.#assertNotDisposed()
    for (let i = 0; i < this.capacity; i++) {
      const particle = this.particles[i]
      particle.life = 0
      particle.x = 0
      particle.y = PARTICLE_HIDDEN_Y
      particle.z = 0
      particle.vx = 0
      particle.vy = 0
      particle.vz = 0
      this.positions[i * 3] = 0
      this.positions[i * 3 + 1] = PARTICLE_HIDDEN_Y
      this.positions[i * 3 + 2] = 0
      this.colors[i * 3] = 0
      this.colors[i * 3 + 1] = 0
      this.colors[i * 3 + 2] = 0
    }
    this.cursor = 0
    this.positionAttribute.needsUpdate = true
    this.colorAttribute.needsUpdate = true
  }

  /**
   * Dispose the geometry and the material and detach the points object.
   * Idempotent.
   */
  dispose() {
    if (this.disposed) return
    this.points.removeFromParent()
    this.geometry.dispose()
    this.material.dispose()
    this.disposed = true
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed particle pool')
    }
  }
}
