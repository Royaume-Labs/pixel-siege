/*
 * Shows air strikes: the craft, the falling bombs and their smoke, the
 * explosions and the irradiated ground. Purely visual: scatter comes from the
 * golden angle, never from the gameplay RNG.
 */
import * as THREE from 'three'
import { STRIKES, type StrikeKind } from '../data/strikes.ts'
import {
  STRIKE_EVENTS,
  type Bomb,
  type StrikeSystem,
} from '../systems/strike-system.ts'
import { ModelLoader } from './model-loader.ts'

const GOLDEN = 2.399963
const PUFFS = 1600
const ZONE_MOTES = 260
/** Seconds between two puffs of a bomb trail. */
const TRAIL_STEP = 0.05
/** Bombs are drawn bigger than life, to be seen coming. */
const BOMB_SCALE: Record<StrikeKind, number> = { drone: 1.6, nuke: 4 }
const FIRE = new THREE.Color(0xffd06a)
const EMBER = new THREE.Color(0xd8481a)
const SMOKE = new THREE.Color(0x55504e)
const ASH = new THREE.Color(0x9a9692)

interface Puff {
  from: THREE.Vector3
  velocity: THREE.Vector3
  age: number
  life: number
  size: number
  /** Seconds before it stops glowing, 0 for smoke. */
  burns: number
}

export interface StrikeViewOptions {
  system: StrikeSystem
  events: {
    on(name: string, listener: (fact: never) => void): () => void
  }
  heightAt(x: number, z: number): number
  loader?: { load(url: string): Promise<{ scene: unknown }> }
}

const fraction = (n: number) => n - Math.floor(n)

export class StrikeView {
  readonly group = new THREE.Group()
  #options: StrikeViewOptions
  #unsubscribe: () => void
  #models = new Map<string, THREE.Object3D>()
  /** One object per craft and per bomb in the sky. */
  #flying = new Map<object, THREE.Object3D>()
  #puffs: Puff[] = Array.from({ length: PUFFS }, () => ({
    from: new THREE.Vector3(),
    velocity: new THREE.Vector3(),
    age: 1,
    life: 0,
    size: 0,
    burns: 0,
  }))
  #cursor = 0
  #trail = 0
  #time = 0
  #smoke: THREE.InstancedMesh
  #motes: THREE.InstancedMesh
  #dummy = new THREE.Object3D()
  #colour = new THREE.Color()
  #at = new THREE.Vector3()

  constructor(options: StrikeViewOptions) {
    this.#options = options
    this.#smoke = this.#instances(
      new THREE.IcosahedronGeometry(1, 0),
      PUFFS,
      new THREE.MeshBasicMaterial({ fog: false }),
    )
    this.#motes = this.#instances(
      new THREE.BoxGeometry(1, 1, 1),
      ZONE_MOTES,
      new THREE.MeshBasicMaterial({
        color: 0x8dff3a,
        fog: false,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      }),
    )
    this.#unsubscribe = options.events.on(
      STRIKE_EVENTS.EXPLODED,
      this.#exploded,
    )
    void this.#load()
  }

  update(dt: number) {
    this.#time += dt
    this.#updateFlying(dt)
    this.#updatePuffs(dt)
    this.#updateZones()
  }

  dispose() {
    this.#unsubscribe()
    this.group.removeFromParent()
    for (const mesh of [this.#smoke, this.#motes]) {
      mesh.geometry.dispose()
      ;(mesh.material as THREE.Material).dispose()
      mesh.dispose()
    }
  }

  #instances(
    geometry: THREE.BufferGeometry,
    count: number,
    material: THREE.Material,
  ) {
    const mesh = new THREE.InstancedMesh(geometry, material, count)
    mesh.frustumCulled = false
    mesh.visible = false
    for (let i = 0; i < count; i++) mesh.setColorAt(i, FIRE)
    this.group.add(mesh)
    return mesh
  }

  async #load() {
    const loader = this.#options.loader ?? new ModelLoader()
    const names = new Set([
      'strike-bomb',
      ...Object.values(STRIKES).map(({ craft }) => craft),
    ])
    for (const name of names) {
      try {
        const { scene } = await loader.load(`/assets/models/loot/${name}.glb`)
        this.#models.set(name, scene as THREE.Object3D)
      } catch (error) {
        console.error(`Strike model "${name}" failed to load`, error)
      }
    }
  }

  #shown(key: object, model: string) {
    let object = this.#flying.get(key)
    if (!object) {
      object = this.#models.get(model)?.clone() ?? new THREE.Group()
      this.#flying.set(key, object)
      this.group.add(object)
    }
    return object
  }

  #updateFlying(dt: number) {
    const { system } = this.#options
    const seen = new Set<object>()
    this.#trail += dt
    const puffing = this.#trail >= TRAIL_STEP
    if (puffing) this.#trail %= TRAIL_STEP
    for (const strike of system.strikes) {
      // Models face -Z.
      const yaw = Math.atan2(-strike.dx, -strike.dz)
      const craft = this.#shown(strike, STRIKES[strike.kind].craft)
      system.craftAt(strike, craft.position)
      craft.rotation.y = yaw
      seen.add(strike)
      for (const bomb of strike.bombs as Bomb[]) {
        if (!system.bombAt(strike, bomb, this.#at)) continue
        const shown = this.#shown(bomb, 'strike-bomb')
        const before = shown.position.clone()
        shown.position.copy(this.#at)
        shown.scale.setScalar(BOMB_SCALE[strike.kind])
        shown.rotation.set(0, yaw, 0, 'YXZ')
        const run = Math.hypot(this.#at.x - before.x, this.#at.z - before.z)
        if (before.lengthSq() > 0) {
          shown.rotation.x = -Math.atan2(before.y - this.#at.y, run)
        }
        seen.add(bomb)
        if (puffing) {
          const size = BOMB_SCALE[strike.kind] * 0.5
          this.#emit(this.#at, 0, 0.6, 0, 2.5, size, 0)
        }
      }
    }
    for (const [key, object] of this.#flying) {
      if (seen.has(key)) continue
      object.removeFromParent()
      this.#flying.delete(key)
    }
  }

  #emit(
    at: { x: number; y: number; z: number },
    vx: number,
    vy: number,
    vz: number,
    life: number,
    size: number,
    burns: number,
  ) {
    const puff = this.#puffs[this.#cursor++ % PUFFS]
    puff.from.set(at.x, at.y, at.z)
    puff.velocity.set(vx, vy, vz)
    puff.age = 0
    puff.life = life
    puff.size = size
    puff.burns = burns
  }

  /** A fireball, a column of smoke, and a cap on top for the big one. */
  #exploded = ({
    kind,
    position,
  }: {
    kind: StrikeKind
    position: { x: number; y: number; z: number }
  }) => {
    const big = kind === 'nuke'
    const reach = STRIKES[kind].blastRadius
    const count = big ? 900 : 130
    for (let i = 0; i < count; i++) {
      const turn = i * GOLDEN
      const a = fraction(i * 0.754878)
      const b = fraction(i * 0.56984)
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
      if (big && i % 3 === 0) {
        // The cap: rises first, then spreads.
        const out = Math.sqrt(a) * 30
        const up = 62 + b * 14 - a * 8
        this.#emit(position, cos * out, up, sin * out, 16, 5 + b * 4, 5)
      } else if (big && i % 3 === 1) {
        this.#emit(position, cos * a * 7, b * 62, sin * a * 7, 15, 4 + a * 3, 3)
      } else {
        const out = reach * (0.35 + a * 0.75)
        this.#emit(
          position,
          cos * out,
          b * reach * (big ? 0.12 : 0.55),
          sin * out,
          (big ? 7 : 3) * (0.5 + b),
          (big ? 4 : 1.4) * (0.6 + a),
          big ? 1.6 : 1.3,
        )
      }
    }
  }

  #updatePuffs(dt: number) {
    let alive = false
    const { position, scale, rotation } = this.#dummy
    for (let i = 0; i < PUFFS; i++) {
      const puff = this.#puffs[i]
      puff.age += dt
      const left = Math.max(0, 1 - puff.age / (puff.life || 1))
      alive ||= left > 0
      // Air stops them quickly, so they hang where the blast threw them.
      const gone = (1 - Math.exp(-puff.age * 1.1)) / 1.1
      position.copy(puff.from).addScaledVector(puff.velocity, gone)
      position.y += puff.age * 0.5
      rotation.set(i, i * GOLDEN, 0)
      scale.setScalar(
        left > 0 ? puff.size * (1 + Math.min(1.5, puff.age)) * left ** 0.4 : 0,
      )
      this.#dummy.updateMatrix()
      this.#smoke.setMatrixAt(i, this.#dummy.matrix)
      const burnt = puff.burns ? puff.age / puff.burns : 1
      if (burnt < 1) this.#colour.lerpColors(FIRE, EMBER, burnt)
      else this.#colour.lerpColors(SMOKE, ASH, Math.min(1, puff.age / 12))
      // Unlit: shades are what tell one puff from the next.
      this.#colour.multiplyScalar(0.72 + 0.42 * fraction(i * 0.381966))
      this.#smoke.setColorAt(i, this.#colour)
    }
    this.#smoke.visible = alive
    if (!alive) return
    this.#smoke.instanceMatrix.needsUpdate = true
    this.#smoke.instanceColor!.needsUpdate = true
  }

  #updateZones() {
    const { zones } = this.#options.system
    this.#motes.visible = zones.length > 0
    if (zones.length === 0) return
    const each = Math.floor(ZONE_MOTES / zones.length)
    const { position, scale, rotation } = this.#dummy
    for (let i = 0; i < ZONE_MOTES; i++) {
      const zone = zones[Math.min(zones.length - 1, Math.floor(i / each))]
      // Spread evenly over the disc, the rim marked by one in four.
      const out = i % 4 === 0 ? 1 : Math.sqrt(fraction(i * 0.754878))
      const turn = i * GOLDEN
      const rise = fraction(i * 0.56984 + this.#time * 0.18)
      position.set(
        zone.x + Math.cos(turn) * out * zone.radius,
        0,
        zone.z + Math.sin(turn) * out * zone.radius,
      )
      position.y = this.#options.heightAt(position.x, position.z) + rise * 7
      rotation.set(turn, this.#time + turn, 0)
      scale.setScalar(0.45 * (1 - rise) * Math.min(1, zone.left / 5))
      this.#dummy.updateMatrix()
      this.#motes.setMatrixAt(i, this.#dummy.matrix)
    }
    this.#motes.instanceMatrix.needsUpdate = true
  }
}
