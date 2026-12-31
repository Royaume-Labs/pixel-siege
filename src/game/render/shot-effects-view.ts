/*
 * Draws the shots of the local player: muzzle flash and its light, tracers
 * leaving the muzzle, ejected casings and what flies off the struck surface.
 * Everything is pooled: firing allocates nothing in the scene.
 *
 * A shot is queued when the gameplay fires and drawn in the same frame, once
 * the weapon view knows where the muzzle is.
 */
import * as THREE from "three"
import { ParticlePool, type ParticlePoolOptions } from "@/game/render/particle-pool"
import { QUALITY, type Quality } from "@/game/render/quality"
import type { FlashLook, ShotEffects } from "@/game/data/shot-effects"
import type { Material } from "@/game/data/sounds"
import type { BeamFx, ParticleFx, Vec3 } from "@/game/weapons/types"

const TRACERS = 256
const CASINGS = 32
const PETALS = 8
const FLASH_RANGE = 9
/** The light sits ahead of the muzzle, so it never washes out the weapon. */
const LIGHT_AHEAD = 1.1
/** Pieces of a lightning bolt, how ragged it is and its reach on nothing. */
const ARC_STEPS = 10
const ARC_SPREAD = 0.3
const ARC_IDLE = 5
/** The flame starts just past the end of the barrel. */
const FLASH_AHEAD = 0.06
/** Faster than this, a projectile leaves a trail of smoke. */
const TRAIL_SPEED = 15
const CASING_SECONDS = 1.8
/** Beyond this a beam ended in the air: nothing was struck. */
const OPEN_AIR = 90
/** Particles the combat system adds on a hit, redrawn here by surface. */
const HIT_COLOURS = new Set([0xffd9a0, 0xffe066])

/** What leaves a struck surface: sparks, then debris. */
const IMPACTS: Readonly<
  Record<
    Material | "flesh",
    {
      sparks: number
      debris: number
      colour: number
    }
  >
> = {
  metal: { sparks: 14, debris: 0, colour: 0x9aa0a8 },
  stone: { sparks: 3, debris: 12, colour: 0xa7a29a },
  wood: { sparks: 0, debris: 12, colour: 0x9a6a38 },
  dirt: { sparks: 0, debris: 16, colour: 0x8a6c46 },
  grass: { sparks: 0, debris: 14, colour: 0x6f7a34 },
  snow: { sparks: 0, debris: 16, colour: 0xf2f6fa },
  sand: { sparks: 0, debris: 16, colour: 0xd9c18a },
  water: { sparks: 0, debris: 18, colour: 0xbfe0f5 },
  glass: { sparks: 8, debris: 8, colour: 0xd8f0ff },
  flesh: { sparks: 0, debris: 10, colour: 0x9c1b14 },
}

interface Tracer {
  mesh: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>
  from: THREE.Vector3
  direction: THREE.Vector3
  distance: number
  travelled: number
  length: number
  speed: number
  /** Seconds a line drawn at once stays. */
  left: number
  /** Struck surface, until the round gets there. */
  surface: Material | "flesh" | null
  alive: boolean
}

interface Casing {
  mesh: THREE.Mesh
  velocity: THREE.Vector3
  spin: number
  left: number
  floor: number
}

export interface Shot {
  effects: ShotEffects
  beams: readonly BeamFx[]
  particles: readonly ParticleFx[]
  /** Where the barrel points. */
  aim: Vec3
}

export interface HeldWeapon {
  locate(part: string, out: THREE.Vector3): THREE.Vector3 | null
}

/** The part of a projectile in flight its trail reads. */
export interface Flying extends Vec3 {
  vx: number
  vy: number
  vz: number
}

export interface ShotEffectsViewOptions {
  /** What a round going from `from` to `to` strikes there, if anything. */
  surfaceAt?: (from: Vec3, to: Vec3) => Material | null
  heightAt?: (x: number, z: number) => number
  random?: () => number
  /** The quality in play, the highest without one: without its point lights the flash lights nothing. */
  quality?: Quality
}

const glow = (colour = 0xffffff) =>
  new THREE.MeshBasicMaterial({
    color: colour,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  })

/** A round soft dot: without it a particle is a square. */
const dotTexture = () => {
  const size = 16
  const pixels = new Uint8Array(size * size * 4)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const away = Math.hypot(x - 7.5, y - 7.5) / 8
      const at = (y * size + x) * 4
      pixels.fill(255, at, at + 3)
      pixels[at + 3] = 255 * Math.max(0, Math.min(1, (1 - away) * 2))
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size)
  texture.needsUpdate = true
  return texture
}

/** A blade of flame: a diamond along +Y, one unit long. */
const petalGeometry = () => {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0.18, 0.35, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, -0.18, 0.35, 0], 3))
  return geometry
}

export class ShotEffectsView {
  readonly group = new THREE.Group()
  readonly #options: ShotEffectsViewOptions
  readonly #random: () => number
  readonly #flash = new THREE.Group()
  readonly #core = glow()
  readonly #outer = glow()
  readonly #petals: THREE.Mesh[] = []
  readonly #tongues: THREE.Mesh[] = []
  readonly #heart: THREE.Mesh
  /** Dark between two shots, never out of the scene: a light that comes or goes rebuilds every shader. None without the point lights of the quality. */
  #light: THREE.PointLight | null = null
  readonly #geometries: THREE.BufferGeometry[]
  readonly #materials: THREE.Material[] = []
  readonly #tracers: Tracer[] = []
  readonly #casings: Casing[] = []
  readonly #sparks: ParticlePool
  readonly #debris: ParticlePool
  readonly #smoke: ParticlePool
  readonly #fire: ParticlePool
  readonly #dot = dotTexture()
  readonly #pending: Shot[] = []
  readonly #aim = new THREE.Vector3()
  readonly #point = new THREE.Vector3()
  readonly #back = new THREE.Vector3()
  readonly #muzzle = new THREE.Vector3()
  readonly #ejector = new THREE.Vector3()
  readonly #start = new THREE.Vector3()
  readonly #next = new THREE.Vector3()
  readonly #end = new THREE.Vector3()
  #flashLeft = 0
  #nextTracer = 0
  #nextCasing = 0

  constructor(options: ShotEffectsViewOptions = {}) {
    this.#options = options
    this.#random = options.random ?? Math.random
    this.group.name = "shot-effects"

    const petal = petalGeometry()
    const heart = new THREE.IcosahedronGeometry(1, 0)
    const box = new THREE.BoxGeometry(1, 1, 1)
    this.#geometries = [petal, heart, box]
    this.#materials.push(this.#core, this.#outer)

    this.#heart = new THREE.Mesh(heart, this.#core)
    this.#flash.add(this.#heart)

    for (let i = 0; i < PETALS; i++) {
      const mesh = new THREE.Mesh(petal, this.#outer)
      this.#petals.push(mesh)
      this.#flash.add(mesh)
    }
    // Two crossed blades along the barrel, seen from any side.
    for (let i = 0; i < 2; i++) {
      const mesh = new THREE.Mesh(petal, this.#core)
      mesh.rotation.set(-Math.PI / 2, (i * Math.PI) / 2, 0, "ZYX")
      this.#tongues.push(mesh)
      this.#flash.add(mesh)
    }

    this.#flash.visible = false
    this.group.add(this.#flash)
    this.setQuality(options.quality ?? QUALITY.high)

    for (let i = 0; i < TRACERS; i++) {
      const material = glow()
      this.#materials.push(material)
      const mesh = new THREE.Mesh(box, material)
      mesh.visible = false
      mesh.frustumCulled = false
      this.group.add(mesh)
      this.#tracers.push({
        mesh,
        from: new THREE.Vector3(),
        direction: new THREE.Vector3(),
        distance: 0,
        travelled: 0,
        length: 0,
        speed: 0,
        left: 0,
        surface: null,
        alive: false,
      })
    }

    const brass = new THREE.MeshLambertMaterial({ color: 0xd9a441 })
    const shell = new THREE.MeshLambertMaterial({ color: 0xb3261e })
    this.#materials.push(brass, shell)

    for (let i = 0; i < CASINGS; i++) {
      const mesh = new THREE.Mesh(box, brass)
      mesh.scale.set(0.009, 0.009, 0.024)
      mesh.visible = false
      mesh.userData = { brass, shell }
      this.group.add(mesh)
      this.#casings.push({ mesh, velocity: new THREE.Vector3(), spin: 0, left: 0, floor: 0 })
    }

    this.#sparks = this.#pool({ capacity: 500, size: 0.07 }, true)
    this.#fire = this.#pool({ capacity: 500, size: 0.3, opacity: 0.8 }, true)
    this.#debris = this.#pool({ capacity: 600, size: 0.1 })
    this.#smoke = this.#pool({ capacity: 400, size: 0.3, opacity: 0.25 })
  }

  #pool(options: ParticlePoolOptions, glowing = false) {
    const pool = new ParticlePool(options)
    const material = pool.points.material as THREE.PointsMaterial
    material.map = this.#dot

    if (glowing) {
      material.blending = THREE.AdditiveBlending
      material.toneMapped = false
    }

    this.group.add(pool.points)
    return pool
  }

  /** Queue a shot of this frame. */
  fire(shot: Shot) {
    this.#pending.push(shot)
  }

  /** From the settings, between two frames: a light coming into the scene or leaving it rebuilds every shader, which the loop never does. */
  setQuality(quality: Quality) {
    if (quality.pointLights === !!this.#light) return

    this.#light?.removeFromParent()
    this.#light?.dispose()
    this.#light = quality.pointLights ? new THREE.PointLight(0xffa645, 0, FLASH_RANGE) : null
    if (this.#light) this.group.add(this.#light)
  }

  /** @param held The weapon in view: where its barrel ends and ejects. */
  update(dt: number, held: HeldWeapon | null, projectiles: readonly Flying[] = []) {
    const muzzle = held?.locate("muzzle", this.#muzzle) ?? null
    const ejector = held?.locate("bolt", this.#ejector) ?? null
    this.#flashLeft -= dt
    // Without a held weapon the flash stays where the shot left from.
    this.#flash.visible = this.#flashLeft > 0 && (!!muzzle || !held)

    if (muzzle && this.#flashLeft > 0) {
      this.#flash.position.copy(muzzle).addScaledVector(this.#aim, FLASH_AHEAD)
    }

    if (this.#light && this.#flashLeft <= 0) this.#light.intensity = 0
    this.#moveTracers(dt)

    for (const shot of this.#pending) this.#draw(shot, muzzle, ejector)

    this.#pending.length = 0
    this.#moveCasings(dt)

    for (const round of projectiles) this.#trail(round)

    this.#fire.update(dt)
    this.#sparks.update(dt)
    this.#debris.update(dt)
    this.#smoke.update(dt)
  }

  dispose() {
    this.group.removeFromParent()

    for (const owned of [...this.#geometries, ...this.#materials]) {
      owned.dispose()
    }

    this.#fire.dispose()
    this.#dot.dispose()
    this.#sparks.dispose()
    this.#debris.dispose()
    this.#smoke.dispose()
    this.#light?.dispose()
  }

  #draw(shot: Shot, muzzle: Vec3 | null, ejector: Vec3 | null) {
    const { effects, beams, particles, aim } = shot
    // Without a weapon model the shot leaves from the gameplay muzzle.
    const from = muzzle ?? beams[0]?.from ?? particles[0]

    if (!from) return

    this.#aim.copy(aim)
    if (effects.flash) this.#muzzleFlash(effects.flash, from)

    if (effects.tracer) {
      if (effects.tracer.arc) this.#discharge(effects, from, beams)
      else for (const beam of beams) this.#launch(effects, from, beam.to)
    } else {
      for (const beam of beams) {
        const surface = this.#surface(from, beam.to)
        if (surface) this.#impact(beam.to, surface, from)
      }
    }

    if (effects.casing !== null && ejector) {
      this.#eject(effects.casing, ejector)
    }
    // Coloured bursts; the muzzle one and the plain hits are ours.
    for (let i = 1; i < particles.length; i++) {
      const p = particles[i]!

      if (HIT_COLOURS.has(p.color)) continue

      this.#debris.burst(p.x, p.y, p.z, p.count, p.color, p.speed, p.life, p.gravity)
    }
  }

  #muzzleFlash(look: FlashLook, at: Vec3) {
    const random = this.#random
    const swell = 0.75 + random() * 0.55
    this.#flashLeft = look.seconds
    this.#core.color.setHex(look.core)
    this.#outer.color.setHex(look.outer)
    this.#flash.position.copy(at).addScaledVector(this.#aim, FLASH_AHEAD)
    this.#point.copy(this.#flash.position).add(this.#aim)
    this.#flash.lookAt(this.#point)
    this.#flash.rotateZ(random() * Math.PI * 2)
    this.#flash.visible = true
    this.#heart.scale.setScalar(look.width * 0.3 * swell)
    this.#petals.forEach((petal, i) => {
      petal.visible = i < look.petals

      if (!petal.visible) return

      const angle = (i / look.petals) * Math.PI * 2 + random() * 0.5
      const reach = look.width * (0.6 + random() * 0.8)
      petal.rotation.set(0, 0, angle)
      petal.scale.set(reach * 0.9, reach, 1)
    })
    // `lookAt` turns +Z to the target: the blades run along it.
    for (const tongue of this.#tongues) {
      tongue.rotation.x = Math.PI / 2
      tongue.scale.set(look.width * swell, look.length * swell, look.width)
    }

    this.#light?.color.setHex(look.outer)
    this.#light?.position.copy(at).addScaledVector(this.#aim, LIGHT_AHEAD)
    if (this.#light) this.#light.intensity = look.light * swell

    for (let i = 0; i < look.sparks; i++) {
      this.#spray(this.#sparks, at, this.#aim, 7, 0.6, 0.09, look.outer, 6)
    }

    for (let i = 0; i < look.smoke; i++) {
      this.#spray(this.#smoke, at, this.#aim, 0.9, 0.7, 0.45, 0x8d8a85, -0.6)
    }
  }

  #trail({ x, y, z, vx, vy, vz }: Flying) {
    const speed = Math.hypot(vx, vy, vz)

    if (speed < TRAIL_SPEED) return

    const back = this.#point.set(-vx, -vy, -vz).divideScalar(speed)
    this.#spray(this.#smoke, { x, y, z }, back, 1.5, 0.3, 0.7, 0x9a968f, -0.4)
    this.#spray(this.#fire, { x, y, z }, back, 3, 0.2, 0.1, 0xff9a2a, 0)
  }

  /** One particle thrown around `direction`. */
  #spray(pool: ParticlePool, at: Vec3, direction: Vec3, speed: number, spread: number, life: number, colour: number, gravity: number) {
    const random = this.#random
    const jitter = () => (random() - 0.5) * 2 * spread
    const pace = speed * (0.4 + random() * 0.8)
    pool.spawn(
      at.x,
      at.y,
      at.z,
      (direction.x + jitter()) * pace,
      (direction.y + jitter()) * pace,
      (direction.z + jitter()) * pace,
      life * (0.6 + random() * 0.8),
      colour,
      gravity,
      1.5,
    )
  }

  #launch(effects: ShotEffects, from: Vec3, to: Vec3, strikes = true) {
    const look = effects.tracer!
    const tracer = this.#tracers[this.#nextTracer]!
    this.#nextTracer = (this.#nextTracer + 1) % TRACERS
    tracer.from.copy(from)
    tracer.direction.copy(to).sub(from)
    tracer.distance = tracer.direction.length()

    if (!tracer.distance) return

    tracer.direction.divideScalar(tracer.distance)
    const whole = look.speed === Infinity
    tracer.length = whole ? tracer.distance : look.length
    tracer.speed = whole ? 0 : look.speed
    // Already out of the barrel on its first frame.
    tracer.travelled = whole ? tracer.distance : Math.min(tracer.distance, look.length * 0.6)
    tracer.left = 0.12
    tracer.surface = strikes ? this.#surface(from, to) : null
    tracer.alive = true
    tracer.mesh.material.color.setHex(look.colour)
    tracer.mesh.material.opacity = 1
    tracer.mesh.scale.set(look.width, look.width, 1)
    this.#point.copy(to)
    tracer.mesh.position.copy(from)
    tracer.mesh.lookAt(this.#point)
    this.#placeTracer(tracer)
  }

  /**
   * Lightning: the first bolt leaves the barrel, the next ones jump from the
   * struck body to the following one. With nobody in reach it dies in the air.
   */
  #discharge(effects: ShotEffects, muzzle: Vec3, beams: readonly BeamFx[]) {
    if (!beams.length) {
      const end = this.#end.copy(this.#aim).multiplyScalar(ARC_IDLE)
      this.#bolt(effects, muzzle, end.add(muzzle), false)
      return
    }

    beams.forEach((beam, index) => this.#bolt(effects, index ? beam.from : muzzle, beam.to))
  }

  // Two ragged strands between two points that stay put.
  #bolt(effects: ShotEffects, from: Vec3, to: Vec3, strikes = true) {
    const length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z)
    const steps = Math.max(2, Math.min(ARC_STEPS, Math.round(length / 0.7)))

    for (let strand = 0; strand < 2; strand++) {
      const start = this.#start.copy(from)

      for (let i = 1; i <= steps; i++) {
        const next = this.#next.copy(from).lerp(to, i / steps)

        if (i < steps) {
          const spread = ARC_SPREAD * (strand ? 1.6 : 1)
          next.x += (this.#random() - 0.5) * spread
          next.y += (this.#random() - 0.5) * spread
          next.z += (this.#random() - 0.5) * spread
        }

        this.#launch(effects, start, next, strikes && !strand && i === steps)
        start.copy(next)
      }
    }
  }

  #placeTracer(tracer: Tracer) {
    const head = Math.min(tracer.travelled, tracer.distance)
    const tail = Math.max(0, tracer.travelled - tracer.length)
    const length = head - tail
    tracer.mesh.visible = length > 0.01
    tracer.mesh.scale.z = Math.max(0.01, length)
    tracer.mesh.position.copy(tracer.from).addScaledVector(tracer.direction, tail + length / 2)

    if (tracer.surface && tracer.travelled >= tracer.distance) {
      this.#point.copy(tracer.from).addScaledVector(tracer.direction, head)
      this.#impact(this.#point, tracer.surface, tracer.from)
      tracer.surface = null
    }
  }

  #moveTracers(dt: number) {
    for (const tracer of this.#tracers) {
      if (!tracer.alive) continue

      if (tracer.speed) {
        tracer.travelled += tracer.speed * dt
        tracer.alive = tracer.travelled - tracer.length < tracer.distance
      } else {
        tracer.left -= dt
        tracer.alive = tracer.left > 0
        tracer.mesh.material.opacity = Math.max(0, tracer.left / 0.12)
      }

      if (tracer.alive) this.#placeTracer(tracer)
      else {
        tracer.mesh.visible = false
        // The last step jumped past the wall: it was still struck.
        if (tracer.surface) {
          this.#point.copy(tracer.from).addScaledVector(tracer.direction, tracer.distance)
          this.#impact(this.#point, tracer.surface, tracer.from)
          tracer.surface = null
        }
      }
    }
  }

  #surface(from: Vec3, to: Vec3): Material | "flesh" | null {
    const reach = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z)

    if (reach > OPEN_AIR) return null
    // A round that stopped short of any scenery stopped in a monster.
    return this.#options.surfaceAt?.(from, to) ?? "flesh"
  }

  #impact(at: Vec3, surface: Material | "flesh", from: Vec3) {
    const { sparks, debris, colour } = IMPACTS[surface]
    // Thrown back towards the shooter.
    const back = this.#back.copy(from).sub(at).normalize()

    for (let i = 0; i < sparks; i++) {
      this.#spray(this.#sparks, at, back, 6, 0.9, 0.28, i % 3 ? 0xffc34d : 0xfff3c4, 14)
    }

    for (let i = 0; i < debris; i++) {
      this.#spray(this.#debris, at, back, 3, 0.9, 0.5, colour, 9)
    }

    if (debris && surface !== "flesh") {
      for (let i = 0; i < 3; i++) {
        this.#spray(this.#smoke, at, back, 0.8, 0.8, 0.6, colour, -0.3)
      }
    }
  }

  #eject(colour: number, at: Vec3) {
    const casing = this.#casings[this.#nextCasing]!
    this.#nextCasing = (this.#nextCasing + 1) % CASINGS
    const { mesh, velocity } = casing
    const random = this.#random
    mesh.material = colour === 0xd9a441 ? mesh.userData.brass : mesh.userData.shell
    mesh.position.copy(at)
    mesh.visible = true
    // To the right of the barrel and up.
    velocity.set(-this.#aim.z, 0, this.#aim.x).multiplyScalar(1.4 + random())
    velocity.y = 1.4 + random()
    casing.spin = 10 + random() * 14
    casing.left = CASING_SECONDS
    casing.floor = this.#options.heightAt?.(at.x, at.z) ?? 0
  }

  #moveCasings(dt: number) {
    for (const casing of this.#casings) {
      const { mesh, velocity } = casing

      if (!mesh.visible) continue

      casing.left -= dt
      mesh.visible = casing.left > 0

      if (mesh.position.y <= casing.floor + 0.02 && velocity.y <= 0) continue

      velocity.y -= 9.8 * dt
      mesh.position.addScaledVector(velocity, dt)
      mesh.position.y = Math.max(mesh.position.y, casing.floor + 0.02)
      mesh.rotation.x += casing.spin * dt
      mesh.rotation.y += casing.spin * 0.6 * dt
    }
  }
}
