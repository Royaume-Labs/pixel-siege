/*
 * The hole a zombie digs its way out of, and the dirt it throws. Purely
 * visual: it uses its own randomness and never touches the gameplay.
 */
import * as THREE from 'three'

export interface SpawnSite {
  x: number
  /** Ground height under the zombie. */
  y: number
  z: number
  yaw: number
  radius: number
  /** Seconds of the entrance. */
  duration: number
}

const MAX_PARTICLES = 1500
const EARTH = [0x5a3f28, 0x3f2c1c, 0x6e5034, 0x4f6b2a]
const HOLE = 0x1a120c
const CLODS = 12
/** Clods thrown per second, over the first part of the entrance. */
const DIG_RATE = 45
const DIG_UNTIL = 0.8
/** Seconds the hole takes to close behind the zombie. */
const LINGER = 0.6
const GRAVITY = 12

/** Progress of `value` between `from` and `to`, eased. */
export function ramp(value: number, from: number, to: number) {
  const t = THREE.MathUtils.clamp((value - from) / (to - from), 0, 1)
  return t * t * (3 - 2 * t)
}

interface Particle {
  life: number
  total: number
  size: number
  position: THREE.Vector3
  velocity: THREE.Vector3
  floor: number
}

interface Hole {
  group: THREE.Group
  disc: THREE.Mesh
  clods: THREE.Mesh[]
  size: number
  age: number
  /** Dirt owed since the last one thrown. */
  due: number
  site: SpawnSite
}

export class SpawnEffects {
  readonly group = new THREE.Group()
  #holes: Hole[] = []
  #particles: Particle[] = []
  #next = 0
  #cubes: THREE.InstancedMesh
  #box = new THREE.BoxGeometry(1, 1, 1)
  #disc = new THREE.CircleGeometry(1, 24)
  #dark = new THREE.MeshBasicMaterial({ color: HOLE })
  #earth = EARTH.map((color) => new THREE.MeshBasicMaterial({ color }))
  #dummy = new THREE.Object3D()
  #tint = new THREE.Color()

  constructor() {
    this.group.name = 'spawn-effects'
    this.#cubes = new THREE.InstancedMesh(
      this.#box,
      new THREE.MeshBasicMaterial(),
      MAX_PARTICLES,
    )
    this.#cubes.frustumCulled = false
    this.#dummy.scale.setScalar(0)
    this.#dummy.updateMatrix()
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.#particles.push({
        life: 0,
        total: 1,
        size: 0,
        position: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        floor: 0,
      })
      this.#cubes.setMatrixAt(i, this.#dummy.matrix)
      this.#cubes.setColorAt(i, this.#tint.set(0xffffff))
    }
    this.group.add(this.#cubes)
  }

  start(site: SpawnSite) {
    const group = new THREE.Group()
    group.position.set(site.x, site.y, site.z)
    group.rotation.y = site.yaw
    this.group.add(group)
    const size = Math.max(0.5, site.radius * 1.9)
    const disc = new THREE.Mesh(this.#disc, this.#dark)
    disc.rotation.x = -Math.PI / 2
    disc.position.y = 0.03
    group.add(disc)
    const clods = Array.from({ length: CLODS }, (_, i) => {
      const clod = new THREE.Mesh(
        this.#box,
        this.#earth[i % this.#earth.length],
      )
      const angle = (i / CLODS) * Math.PI * 2
      clod.position.set(Math.cos(angle) * size, 0.04, Math.sin(angle) * size)
      clod.rotation.set(i, i * 2, i * 3)
      group.add(clod)
      return clod
    })
    const hole = { group, disc, clods, size, age: 0, due: 0, site }
    this.#holes.push(hole)
    this.#open(hole)
  }

  update(dt: number) {
    for (let i = this.#holes.length - 1; i >= 0; i--) {
      const hole = this.#holes[i]!
      hole.age += dt
      if (hole.age >= hole.site.duration + LINGER) {
        this.group.remove(hole.group)
        this.#holes.splice(i, 1)
        continue
      }
      this.#open(hole)
      this.#dig(hole, dt)
    }
    this.#moveParticles(dt)
  }

  dispose() {
    this.group.removeFromParent()
    this.group.clear()
    this.#holes.length = 0
    this.#cubes.dispose()
    ;(this.#cubes.material as THREE.Material).dispose()
    this.#box.dispose()
    this.#disc.dispose()
    for (const material of [this.#dark, ...this.#earth]) material.dispose()
  }

  #open({ disc, clods, size, age, site }: Hole) {
    const p = age / site.duration
    const open = ramp(p, 0, 0.15) * (1 - ramp(p, 1, 1.3))
    disc.scale.setScalar(size * open)
    for (const clod of clods) clod.scale.setScalar(size * 0.13 * open)
  }

  #dig(hole: Hole, dt: number) {
    if (hole.age / hole.site.duration > DIG_UNTIL) return
    hole.due += DIG_RATE * dt
    const count = Math.floor(hole.due)
    if (count === 0) return
    hole.due -= count
    for (let i = 0; i < count; i++) this.#throw(hole.site)
    this.#cubes.instanceColor!.needsUpdate = true
  }

  #throw(site: SpawnSite) {
    const index = this.#next
    this.#next = (this.#next + 1) % MAX_PARTICLES
    const particle = this.#particles[index]!
    const angle = Math.random() * Math.PI * 2
    const reach = Math.random() * site.radius
    particle.position.set(
      site.x + Math.cos(angle) * reach,
      site.y + Math.random() * 0.1,
      site.z + Math.sin(angle) * reach,
    )
    const push = 1.6 * (0.3 + Math.random() * 0.7)
    particle.velocity.set(
      Math.cos(angle) * push,
      3.4 * (0.4 + Math.random() * 0.6),
      Math.sin(angle) * push,
    )
    particle.total = particle.life = 0.9 * (0.6 + Math.random() * 0.4)
    particle.size = 0.14 * (0.6 + Math.random() * 0.8)
    particle.floor = site.y
    const colour = EARTH[Math.floor(Math.random() * EARTH.length)]!
    this.#cubes.setColorAt(index, this.#tint.set(colour))
  }

  #moveParticles(dt: number) {
    let moved = false
    this.#particles.forEach((particle, i) => {
      if (particle.life <= 0) return
      moved = true
      particle.life -= dt
      const { position, velocity } = particle
      velocity.y -= GRAVITY * dt
      position.addScaledVector(velocity, dt)
      if (position.y < particle.floor) {
        position.y = particle.floor
        velocity.set(0, 0, 0)
      }
      this.#dummy.position.copy(position)
      this.#dummy.scale.setScalar(
        particle.life > 0
          ? particle.size * Math.min(1, (particle.life / particle.total) * 2)
          : 0,
      )
      this.#dummy.updateMatrix()
      this.#cubes.setMatrixAt(i, this.#dummy.matrix)
    })
    if (moved) this.#cubes.instanceMatrix.needsUpdate = true
  }
}
