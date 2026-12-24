/*
 * Scenery of the monster entrances: holes, portals, lightning, webs, beams and
 * their voxel particles. Purely visual: it uses its own randomness and never
 * touches the gameplay.
 */
import * as THREE from 'three'

import type { SpawnStyle } from '../data/spawn-styles.ts'

export interface SpawnSite {
  x: number
  /** Ground height under the monster. */
  y: number
  z: number
  yaw: number
  radius: number
  height: number
  colour: number
  /** Seconds of the entrance. */
  duration: number
}

const MAX_PARTICLES = 1500
/** Webs left hanging from the sky, the oldest goes first. */
const MAX_THREADS = 24
/** Height the threads hang from, far enough to reach into the sky dome. */
const SKY_ANCHOR = 90
/** Height the spiders start from. */
export const WEB_DROP = 16
export const SKY_DROP = 22
/** Fraction of the entrance at which the lightning strikes. */
export const STRIKE_AT = 0.35

const EARTH = [0x5a3f28, 0x3f2c1c, 0x6e5034, 0x4f6b2a]
const DUST = [0xb9a684, 0x9c8a6c, 0xcfc0a0]
const WATER = [0x4fb4e8, 0x2f7fc0, 0xbfe9ff]
const SMOKE = [0x1c1a22, 0x35303f, 0x4a4458]
const SILK = 0xf4f6ff

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
/** Progress of `value` between `from` and `to`, eased. */
export function ramp(value: number, from: number, to: number) {
  const t = clamp01((value - from) / (to - from))
  return t * t * (3 - 2 * t)
}

/** Height of a spider above the ground, `p` being its entrance progress. */
export function webHeight(p: number) {
  const fall = clamp01(p / 0.8)
  // Fast, then braked by its thread with a small bounce at the bottom.
  const bounce = p > 0.8 ? Math.sin(((p - 0.8) / 0.2) * Math.PI) * 0.35 : 0
  return WEB_DROP * (1 - fall) ** 2 + bounce
}

interface Particle {
  life: number
  total: number
  size: number
  gravity: number
  position: THREE.Vector3
  velocity: THREE.Vector3
  floor: number
}

interface Burst {
  colours: readonly number[]
  count: number
  speed?: number
  up?: number
  size?: number
  life?: number
  gravity?: number
  spread?: number
}

interface Effect {
  group: THREE.Group
  age: number
  total: number
  site: SpawnSite
  /** `p` goes from 0 to 1 over the entrance, then beyond while lingering. */
  tick: (p: number, dt: number) => void
}

export class SpawnEffects {
  readonly group = new THREE.Group()
  #effects: Effect[] = []
  #threads: THREE.Group[] = []
  #particles: Particle[] = []
  #next = 0
  #cubes: THREE.InstancedMesh
  #box = new THREE.BoxGeometry(1, 1, 1)
  #disc = new THREE.CircleGeometry(1, 24)
  #ring = new THREE.RingGeometry(0.82, 1, 32)
  #tube = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true)
  #materials = new Map<string, THREE.MeshBasicMaterial>()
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
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.#particles.push({
        life: 0,
        total: 1,
        size: 0,
        gravity: 0,
        position: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        floor: 0,
      })
      this.#dummy.scale.setScalar(0)
      this.#dummy.updateMatrix()
      this.#cubes.setMatrixAt(i, this.#dummy.matrix)
      this.#cubes.setColorAt(i, this.#tint.set(0xffffff))
    }
    this.group.add(this.#cubes)
  }

  start(style: SpawnStyle, site: SpawnSite) {
    const group = new THREE.Group()
    group.position.set(site.x, site.y, site.z)
    group.rotation.y = site.yaw
    this.group.add(group)
    const tick = this.#build(style, group, site)
    const linger = style === 'lightning' ? 1 : 0.6
    const effect = { group, age: 0, total: site.duration + linger, site, tick }
    this.#effects.push(effect)
    tick(0, 0)
  }

  update(dt: number) {
    for (let i = this.#effects.length - 1; i >= 0; i--) {
      const effect = this.#effects[i]
      effect.age += dt
      if (effect.age >= effect.total) {
        this.group.remove(effect.group)
        this.#effects.splice(i, 1)
        continue
      }
      effect.tick(effect.age / effect.site.duration, dt)
    }
    this.#moveParticles(dt)
  }

  dispose() {
    this.group.removeFromParent()
    this.group.clear()
    this.#effects.length = 0
    this.#threads.length = 0
    this.#cubes.dispose()
    ;(this.#cubes.material as THREE.Material).dispose()
    for (const geometry of [this.#box, this.#disc, this.#ring, this.#tube]) {
      geometry.dispose()
    }
    for (const material of this.#materials.values()) material.dispose()
    this.#materials.clear()
  }

  /** Shared material; `glow` adds light instead of covering. */
  #material(colour: number, opacity = 1, glow = false) {
    const key = `${colour}:${opacity}:${glow}`
    let material = this.#materials.get(key)
    if (!material) {
      material = new THREE.MeshBasicMaterial({
        color: colour,
        opacity,
        transparent: glow || opacity < 1,
        depthWrite: !glow && opacity === 1,
        side: THREE.DoubleSide,
        blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
      })
      this.#materials.set(key, material)
    }
    return material
  }

  #mesh(
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
  ) {
    const mesh = new THREE.Mesh(geometry, material)
    parent.add(mesh)
    return mesh
  }

  #flat(
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    lift: number,
  ) {
    const mesh = this.#mesh(parent, geometry, material)
    mesh.rotation.x = -Math.PI / 2
    mesh.position.y = lift
    return mesh
  }

  #burst(site: SpawnSite, burst: Burst, at = 0) {
    const { colours, count, speed = 2, up = 3, size = 0.14 } = burst
    const { life = 0.9, gravity = 12, spread = site.radius } = burst
    for (let i = 0; i < count; i++) {
      const index = this.#next
      this.#next = (this.#next + 1) % MAX_PARTICLES
      const particle = this.#particles[index]
      const angle = Math.random() * Math.PI * 2
      const reach = Math.random() * spread
      particle.position.set(
        site.x + Math.cos(angle) * reach,
        site.y + at + Math.random() * 0.1,
        site.z + Math.sin(angle) * reach,
      )
      const push = speed * (0.3 + Math.random() * 0.7)
      particle.velocity.set(
        Math.cos(angle) * push,
        up * (0.4 + Math.random() * 0.6),
        Math.sin(angle) * push,
      )
      particle.total = particle.life = life * (0.6 + Math.random() * 0.4)
      particle.size = size * (0.6 + Math.random() * 0.8)
      particle.gravity = gravity
      particle.floor = site.y
      const colour = colours[Math.floor(Math.random() * colours.length)]
      this.#cubes.setColorAt(index, this.#tint.set(colour))
    }
    if (this.#cubes.instanceColor) this.#cubes.instanceColor.needsUpdate = true
  }

  #moveParticles(dt: number) {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const particle = this.#particles[i]
      if (particle.life <= 0) continue
      particle.life -= dt
      const { position, velocity } = particle
      velocity.y -= particle.gravity * dt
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
    }
    this.#cubes.instanceMatrix.needsUpdate = true
  }

  /** Emits a burst `rate` times a second while the effect runs. */
  #stream(site: SpawnSite, rate: number, until: number, burst: Burst) {
    let due = 0
    return (p: number, dt: number, at = 0) => {
      if (p > until) return
      due += rate * dt
      const count = Math.floor(due)
      if (count === 0) return
      due -= count
      this.#burst(site, { ...burst, count }, at)
    }
  }

  /** Runs `action` the first time the progress reaches `when`. */
  #once(when: number, action: () => void) {
    let done = false
    return (p: number) => {
      if (done || p < when) return
      done = true
      action()
    }
  }

  #build(
    style: SpawnStyle,
    group: THREE.Group,
    site: SpawnSite,
  ): Effect['tick'] {
    const size = Math.max(0.5, site.radius * 1.9)
    switch (style) {
      case 'ground':
      case 'burrow':
        return this.#hole(group, site, size)
      case 'portal':
        return this.#floorPortal(group, site, size)
      case 'rift':
        return this.#rift(group, site)
      case 'web':
        return this.#web(group, site)
      case 'sky-drop':
        return this.#meteor(group, site, size)
      case 'beam':
        return this.#beam(group, site, size)
      case 'swoop':
        return this.#skyRift(group, site, size)
      case 'smoke':
        return this.#smoke(group, site, size)
      case 'splash':
        return this.#puddle(group, site, size)
      case 'leap':
        return this.#dustCloud(site)
      case 'lightning':
        return this.#lightning(group, site, size)
    }
  }

  #hole(group: THREE.Group, site: SpawnSite, size: number) {
    const hole = this.#flat(group, this.#disc, this.#material(0x1a120c), 0.03)
    const clods: THREE.Mesh[] = []
    for (let i = 0; i < 12; i++) {
      const clod = this.#mesh(
        group,
        this.#box,
        this.#material(EARTH[i % EARTH.length]),
      )
      const angle = (i / 12) * Math.PI * 2
      clod.position.set(Math.cos(angle) * size, 0.04, Math.sin(angle) * size)
      clod.rotation.set(i, i * 2, i * 3)
      clods.push(clod)
    }
    const dirt = this.#stream(site, 45, 0.8, {
      colours: EARTH,
      count: 0,
      speed: 1.6,
      up: 3.4,
    })
    return (p: number, dt: number) => {
      const open = ramp(p, 0, 0.15) * (1 - ramp(p, 1, 1.3))
      hole.scale.setScalar(size * open)
      for (const clod of clods) clod.scale.setScalar(size * 0.13 * open)
      dirt(p, dt)
    }
  }

  #floorPortal(group: THREE.Group, site: SpawnSite, size: number) {
    const { colour } = site
    this.#flat(group, this.#disc, this.#material(0x07040c), 0.03)
    const swirl = new THREE.Group()
    swirl.position.y = 0.05
    group.add(swirl)
    this.#flat(swirl, this.#ring, this.#material(colour), 0)
    this.#flat(swirl, this.#disc, this.#material(colour, 0.25, true), 0.01)
    for (let i = 0; i < 18; i++) {
      const spark = this.#mesh(swirl, this.#box, this.#material(colour))
      const angle = i * 0.9
      const reach = 0.25 + (i / 18) * 0.65
      spark.position.set(Math.cos(angle) * reach, 0, Math.sin(angle) * reach)
      spark.scale.setScalar(0.09)
    }
    const glow = this.#mesh(
      group,
      this.#tube,
      this.#material(colour, 0.22, true),
    )
    const motes = this.#stream(site, 30, 1, {
      colours: [colour, 0xffffff],
      count: 0,
      speed: 0.2,
      up: 2.2,
      gravity: -1,
      size: 0.09,
    })
    return (p: number, dt: number) => {
      const open = ramp(p, 0, 0.18) * (1 - ramp(p, 1, 1.3))
      group.scale.set(size * open, 1, size * open)
      swirl.rotation.y -= dt * 5
      glow.scale.set(1, 0.6 * open, 1)
      glow.position.y = 0.3 * open
      motes(p, dt)
    }
  }

  /** Upright portal behind the monster, it walks out of it. */
  #rift(group: THREE.Group, site: SpawnSite) {
    const { colour, height, radius } = site
    const gate = new THREE.Group()
    gate.position.set(0, height * 0.55, radius + 0.45)
    group.add(gate)
    this.#mesh(gate, this.#disc, this.#material(0x0a0614))
    this.#mesh(gate, this.#disc, this.#material(colour, 0.3, true))
    const rim = this.#mesh(gate, this.#ring, this.#material(colour))
    const sparks = new THREE.Group()
    gate.add(sparks)
    for (let i = 0; i < 16; i++) {
      const spark = this.#mesh(sparks, this.#box, this.#material(colour))
      const angle = i * 1.3
      const reach = 0.3 + (i % 5) * 0.14
      spark.position.set(Math.cos(angle) * reach, Math.sin(angle) * reach, 0)
      spark.scale.setScalar(0.08)
    }
    return (p: number, dt: number) => {
      const open = ramp(p, 0, 0.2) * (1 - ramp(p, 1, 1.35))
      gate.scale.set(height * 0.48 * open, height * 0.68 * open, 1)
      rim.rotation.z += dt * 2
      sparks.rotation.z -= dt * 6
    }
  }

  #web(group: THREE.Group, site: SpawnSite) {
    const thread = new THREE.Group()
    thread.position.set(site.x, site.y, site.z)
    this.group.add(thread)
    this.#threads.push(thread)
    if (this.#threads.length > MAX_THREADS) {
      this.group.remove(this.#threads.shift()!)
    }
    const line = this.#mesh(thread, this.#box, this.#material(SILK, 0.85))
    // Web on the ground, spun when the spider lands.
    const patch = new THREE.Group()
    patch.position.y = 0.04
    thread.add(patch)
    const reach = Math.max(0.6, site.radius * 2.2)
    for (let i = 0; i < 8; i++) {
      const spoke = this.#mesh(patch, this.#box, this.#material(SILK, 0.6))
      spoke.rotation.y = (i / 8) * Math.PI
      spoke.scale.set(reach * 2, 0.01, 0.015)
    }
    for (const at of [0.35, 0.65, 0.95]) {
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2
        const rung = this.#mesh(patch, this.#box, this.#material(SILK, 0.6))
        const far = reach * at
        rung.position.set(Math.cos(angle) * far, 0, Math.sin(angle) * far)
        rung.rotation.y = -angle + Math.PI / 2
        rung.scale.set(far * 0.62, 0.01, 0.015)
      }
    }
    const landing = this.#once(0.8, () =>
      this.#burst(site, { colours: [SILK], count: 14, up: 1.5, size: 0.07 }),
    )
    const tick = (p: number) => {
      const bottom = webHeight(Math.min(p, 1)) + site.height * 0.85
      const length = SKY_ANCHOR - (p >= 1 ? 0 : bottom)
      line.scale.set(0.03, length, 0.03)
      line.position.y = SKY_ANCHOR - length / 2
      patch.scale.setScalar(ramp(p, 0.75, 1))
      landing(p)
    }
    group.visible = false
    return tick
  }

  #meteor(group: THREE.Group, site: SpawnSite, size: number) {
    const shade = this.#flat(
      group,
      this.#disc,
      this.#material(0x000000, 0.4),
      0.02,
    )
    const streak = this.#mesh(
      group,
      this.#tube,
      this.#material(site.colour, 0.15, true),
    )
    const shock = this.#flat(
      group,
      this.#ring,
      this.#material(0xfff1d0, 0.8, true),
      0.08,
    )
    const cracks = this.#cracks(group, size * 2.2, 0x2a1d12)
    const impact = this.#once(0.65, () => {
      this.#burst(site, {
        colours: EARTH,
        count: 50,
        speed: 5,
        up: 5,
        size: 0.22,
      })
      this.#burst(site, {
        colours: DUST,
        count: 40,
        speed: 6,
        up: 1,
        size: 0.3,
        gravity: 2,
      })
    })
    return (p: number) => {
      const falling = p < 0.65
      shade.scale.setScalar(size * (falling ? ramp(p, 0, 0.65) : 0))
      streak.visible = falling
      const y = SKY_DROP * (1 - clamp01(p / 0.65) ** 2)
      streak.scale.set(site.radius, 4, site.radius)
      streak.position.y = y + site.height + 2
      shock.visible = !falling && p < 1.1
      shock.scale.setScalar(size * (1 + ramp(p, 0.65, 1.1) * 4))
      cracks.scale.setScalar(falling ? 0 : 1 - ramp(p, 1.1, 1.4))
      impact(p)
    }
  }

  #cracks(group: THREE.Group, reach: number, colour: number) {
    const cracks = new THREE.Group()
    cracks.position.y = 0.035
    group.add(cracks)
    for (let i = 0; i < 9; i++) {
      let angle = (i / 9) * Math.PI * 2
      let x = 0
      let z = 0
      for (let step = 0; step < 3; step++) {
        angle += (Math.random() - 0.5) * 0.9
        const length = (reach / 3) * (0.6 + Math.random() * 0.6)
        const piece = this.#mesh(cracks, this.#box, this.#material(colour))
        piece.position.set(
          x + (Math.cos(angle) * length) / 2,
          0,
          z + (Math.sin(angle) * length) / 2,
        )
        piece.rotation.y = -angle
        piece.scale.set(length, 0.01, 0.09 - step * 0.025)
        x += Math.cos(angle) * length
        z += Math.sin(angle) * length
      }
    }
    return cracks
  }

  #beam(group: THREE.Group, site: SpawnSite, size: number) {
    const colour = site.colour
    const outer = this.#mesh(
      group,
      this.#tube,
      this.#material(colour, 0.25, true),
    )
    const core = this.#mesh(
      group,
      this.#tube,
      this.#material(0xffffff, 0.1, true),
    )
    const pad = this.#flat(group, this.#ring, this.#material(colour), 0.04)
    const scan = this.#flat(group, this.#ring, this.#material(colour), 0)
    const sparks = this.#stream(site, 35, 1, {
      colours: [colour, 0xffffff],
      count: 0,
      speed: 1,
      up: 1,
      gravity: -3,
      size: 0.07,
    })
    return (p: number, dt: number) => {
      const on = ramp(p, 0, 0.2) * (1 - ramp(p, 0.85, 1.15))
      outer.scale.set(size * on, 30, size * on)
      core.scale.set(size * 0.45 * on, 30, size * 0.45 * on)
      outer.position.y = core.position.y = 15
      pad.scale.setScalar(size * 1.2 * on)
      scan.scale.setScalar(size * on)
      scan.position.y = ramp(p, 0.15, 0.85) * site.height
      sparks(p, dt)
    }
  }

  #skyRift(group: THREE.Group, site: SpawnSite, size: number) {
    const gate = new THREE.Group()
    // Where the dive starts, see the `swoop` pose.
    gate.position.set(0, 7, 3.5)
    gate.rotation.x = 0.9
    group.add(gate)
    this.#mesh(gate, this.#disc, this.#material(0x0a0614, 0.85))
    this.#mesh(gate, this.#disc, this.#material(site.colour, 0.35, true))
    const rim = this.#mesh(gate, this.#ring, this.#material(site.colour))
    const trail = this.#stream(site, 30, 0.9, {
      colours: [site.colour, 0xffffff],
      count: 0,
      speed: 0.3,
      up: 0.3,
      gravity: 1,
      size: 0.1,
      life: 0.5,
    })
    return (p: number, dt: number) => {
      const open = ramp(p, 0, 0.15) * (1 - ramp(p, 0.55, 0.85))
      gate.scale.setScalar(size * 1.3 * open)
      rim.rotation.z += dt * 4
      const left = 1 - ramp(p, 0, 1)
      trail(p, dt, 7 * left)
    }
  }

  #smoke(group: THREE.Group, site: SpawnSite, size: number) {
    const pool = this.#flat(
      group,
      this.#disc,
      this.#material(0x0b0910, 0.75),
      0.03,
    )
    const smoke = this.#stream(site, 90, 0.85, {
      colours: SMOKE,
      count: 0,
      speed: 0.5,
      up: 1.8,
      gravity: -0.8,
      size: 0.2,
      spread: size,
    })
    return (p: number, dt: number) => {
      pool.scale.setScalar(size * ramp(p, 0, 0.3) * (1 - ramp(p, 1, 1.35)))
      smoke(p, dt)
    }
  }

  #puddle(group: THREE.Group, site: SpawnSite, size: number) {
    const water = this.#flat(
      group,
      this.#disc,
      this.#material(0x2f7fc0, 0.75),
      0.03,
    )
    const waves = [0, 1].map(() =>
      this.#flat(group, this.#ring, this.#material(0xbfe9ff, 0.7, true), 0.05),
    )
    const drops = this.#stream(site, 55, 0.8, {
      colours: WATER,
      count: 0,
      speed: 2,
      up: 4,
      size: 0.12,
    })
    return (p: number, dt: number) => {
      const open = ramp(p, 0, 0.2) * (1 - ramp(p, 1, 1.35))
      water.scale.setScalar(size * 0.85 * open)
      waves.forEach((wave, i) => {
        const t = (p * 1.6 + i * 0.5) % 1
        wave.scale.setScalar(size * (0.3 + t * 0.8) * open)
      })
      drops(p, dt)
    }
  }

  #dustCloud(site: SpawnSite) {
    const dust = this.#stream(site, 120, 0.35, {
      colours: DUST,
      count: 0,
      speed: 2.5,
      up: 1.4,
      gravity: 1.5,
      size: 0.16,
      spread: site.radius * 2,
    })
    const landing = this.#once(0.75, () =>
      this.#burst(site, { colours: DUST, count: 20, speed: 3, up: 1.5 }),
    )
    return (p: number, dt: number) => {
      dust(p, dt)
      landing(p)
    }
  }

  /** A warning circle, then a bolt of the colour of the boss. */
  #lightning(group: THREE.Group, site: SpawnSite, size: number) {
    const { colour } = site
    const mark = this.#flat(group, this.#ring, this.#material(colour), 0.05)
    const halo = this.#flat(
      group,
      this.#disc,
      this.#material(colour, 0.25, true),
      0.04,
    )
    const bolt = new THREE.Group()
    const core = this.#material(0xffffff)
    const glow = this.#material(colour, 0.55, true)
    group.add(bolt)
    const pieces: THREE.Mesh[] = []
    for (let i = 0; i < 24; i++) {
      pieces.push(this.#mesh(bolt, this.#box, i % 2 === 0 ? core : glow))
    }
    const from = new THREE.Vector3()
    const to = new THREE.Vector3()
    const up = new THREE.Vector3(0, 1, 0)
    const redraw = () => {
      from.set((Math.random() - 0.5) * 6, 45, (Math.random() - 0.5) * 6)
      for (let i = 0; i < 12; i++) {
        const left = 1 - (i + 1) / 12
        // Short segments near the ground, where the zigzag is seen.
        const jitter = left > 0 ? 2.6 : 0
        to.set(
          (Math.random() - 0.5) * jitter,
          45 * left * left,
          (Math.random() - 0.5) * jitter,
        )
        const inner = pieces[i * 2]
        const outer = pieces[i * 2 + 1]
        const length = from.distanceTo(to)
        inner.position.addVectors(from, to).multiplyScalar(0.5)
        inner.quaternion.setFromUnitVectors(
          up,
          from.clone().sub(to).normalize(),
        )
        inner.scale.set(0.45, length, 0.45)
        outer.position.copy(inner.position)
        outer.quaternion.copy(inner.quaternion)
        outer.scale.set(1.3, length, 1.3)
        from.copy(to)
      }
    }
    const flash = this.#mesh(
      group,
      this.#tube,
      this.#material(colour, 0.14, true),
    )
    const shock = this.#flat(
      group,
      this.#ring,
      this.#material(colour, 0.8, true),
      0.1,
    )
    const cracks = this.#cracks(group, size * 2.6, colour)
    const charge = this.#stream(site, 60, STRIKE_AT, {
      colours: [colour, 0xffffff],
      count: 0,
      speed: -1,
      up: 2.5,
      gravity: -2,
      size: 0.1,
      spread: size * 1.8,
    })
    const strike = this.#once(STRIKE_AT, () => {
      this.#burst(site, {
        colours: [colour, 0xffffff],
        count: 70,
        speed: 8,
        up: 7,
      })
      this.#burst(site, {
        colours: EARTH,
        count: 40,
        speed: 5,
        up: 6,
        size: 0.25,
      })
    })
    let flicker = 0
    return (p: number, dt: number) => {
      const before = p < STRIKE_AT
      mark.scale.setScalar(size * 1.4 * (1.6 - ramp(p, 0, STRIKE_AT) * 0.6))
      mark.visible = p < 1.1
      mark.rotation.z += dt * 3
      halo.scale.setScalar(
        size * 1.4 * ramp(p, 0, STRIKE_AT) * (1 - ramp(p, 0.8, 1.2)),
      )
      // The main strike, then two smaller ones.
      const live =
        (!before && p < 0.52) ||
        (p > 0.68 && p < 0.74) ||
        (p > 0.86 && p < 0.92)
      bolt.visible = live
      flicker -= dt
      if (live && flicker <= 0) {
        flicker = 0.05
        redraw()
      }
      const burst = clamp01((p - STRIKE_AT) / 0.14)
      flash.visible = !before && burst < 1
      flash.scale.set(size * (1 + burst), 3, size * (1 + burst))
      flash.position.y = 1.5
      shock.visible = !before && p < 0.85
      shock.scale.setScalar(size * (1 + ramp(p, STRIKE_AT, 0.85) * 6))
      cracks.scale.setScalar(before ? 0 : 1 - ramp(p, 1.1, 1.35))
      charge(p, dt)
      strike(p)
    }
  }
}
