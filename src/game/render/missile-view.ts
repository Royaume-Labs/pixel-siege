/*
 * Shows the launcher, the missile in the sky and the mushroom cloud where it
 * lands. Purely visual: offsets come from the golden angle, never from the
 * gameplay RNG. Everything far away ignores the fog, to be seen from anywhere.
 */
import * as THREE from 'three'
import { MISSILE } from '../data/missile.ts'
import {
  MISSILE_EVENTS,
  type MissileSystem,
} from '../systems/missile-system.ts'
import { ModelLoader } from './model-loader.ts'

const MODEL =
  '/assets/models/environment/35-industrial-military-extras/rocket-launch-pad.glb'
/** Parts of the pad model that leave with the missile. */
const ROCKET_PARTS = ['rocket', 'engines', 'boosters']
/** Height of the engine nozzles in the pad model. */
const NOZZLE_HEIGHT = 3
const GOLDEN = 2.399963
const UP = new THREE.Vector3(0, 1, 0)

const TRAIL_PUFFS = 500
const TRAIL_LIFE = 16
/** Seconds between two puffs of the trail. */
const TRAIL_STEP = 0.04
const TRAIL_BORN = new THREE.Color(0xffd08a)
const TRAIL_OLD = new THREE.Color(0x9a9aa2)

const CLOUD_SECONDS = 18
const STEM = 160
const CAP = 320
const DUST = 120
const CLOUD = STEM + CAP + DUST
const FLASH_SECONDS = 0.7
const RING_SECONDS = 2.2
/** Colour of the cloud at `[seconds, hex]`, blended between steps. */
const HEAT: readonly (readonly [number, THREE.Color])[] = (
  [
    [0, 0xffffff],
    [0.5, 0xffe27a],
    [1.8, 0xff7a1f],
    [4, 0x9c2f14],
    [8, 0x4c4240],
    [CLOUD_SECONDS, 0x8b8784],
  ] as const
).map(([at, hex]) => [at, new THREE.Color(hex)])

const ease = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3
const fraction = (n: number) => n - Math.floor(n)

function heatAt(seconds: number, out: THREE.Color): THREE.Color {
  let i = 1
  while (i < HEAT.length - 1 && seconds > HEAT[i][0]) i++
  const [from, a] = HEAT[i - 1]
  const [to, b] = HEAT[i]
  return out.lerpColors(a, b, Math.min(1, (seconds - from) / (to - from)))
}

export interface MissileViewOptions {
  system: MissileSystem
  events: {
    on(name: string, listener: (fact: never) => void): () => void
  }
  heightAt: (x: number, z: number) => number
  loader?: { load(url: string): Promise<{ scene: THREE.Object3D }> }
}

export class MissileView {
  readonly group = new THREE.Group()
  private readonly options: MissileViewOptions
  private readonly unsubscribe: () => void
  private readonly disposables: { dispose(): void }[] = []
  /** Rocket in flight, its origin at the nozzles. */
  private readonly missile = new THREE.Group()
  private parked: THREE.Object3D[] = []
  private readonly trail: THREE.InstancedMesh
  private readonly puffs = Array.from({ length: TRAIL_PUFFS }, () => ({
    position: new THREE.Vector3(),
    age: TRAIL_LIFE,
  }))
  private cursor = 0
  private sinceLastPuff = 0
  private readonly cloud: THREE.InstancedMesh
  private readonly flash: THREE.Mesh
  private readonly ring: THREE.Mesh
  private readonly centre = new THREE.Vector3()
  private cloudAge = CLOUD_SECONDS
  private disposed = false
  private readonly dummy = new THREE.Object3D()
  private readonly colour = new THREE.Color()
  private readonly at = new THREE.Vector3()
  private readonly ahead = new THREE.Vector3()

  constructor(options: MissileViewOptions) {
    this.options = options
    const block = this.track(new THREE.IcosahedronGeometry(1, 0))
    const smoke = () =>
      this.track(new THREE.MeshLambertMaterial({ fog: false, emissive: 0 }))
    const unlit = () => this.track(new THREE.MeshBasicMaterial({ fog: false }))
    const instances = (count: number, material: THREE.Material) => {
      const mesh = new THREE.InstancedMesh(block, material, count)
      this.track(mesh)
      // Puffs spread far from where the mesh was built.
      mesh.frustumCulled = false
      mesh.visible = false
      for (let i = 0; i < count; i++) mesh.setColorAt(i, TRAIL_OLD)
      this.group.add(mesh)
      return mesh
    }
    this.trail = instances(TRAIL_PUFFS, unlit())
    this.cloud = instances(CLOUD, unlit())

    const glow = (geometry: THREE.BufferGeometry, color: number) => {
      const mesh = new THREE.Mesh(
        this.track(geometry),
        this.track(
          new THREE.MeshBasicMaterial({
            color,
            fog: false,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
        ),
      )
      mesh.visible = false
      this.group.add(mesh)
      return mesh
    }
    this.flash = glow(new THREE.IcosahedronGeometry(1, 2), 0xfff1c0)
    this.ring = glow(
      new THREE.TorusGeometry(1, 0.04, 4, 64).rotateX(Math.PI / 2),
      0xffd9a0,
    )

    const flame = new THREE.Mesh(
      this.track(new THREE.ConeGeometry(1.4, 9, 8).rotateX(Math.PI)),
      this.track(smoke()),
    )
    flame.material.color.set(0xff9a2e)
    flame.material.emissive.set(0xff7a10)
    flame.position.y = -4.5
    this.missile.add(flame)
    this.missile.visible = false
    this.group.add(this.missile)

    this.unsubscribe = options.events.on(MISSILE_EVENTS.EXPLODED, this.exploded)
    void this.load()
  }

  update(dt: number): void {
    this.updateMissile(dt)
    this.updateTrail(dt)
    this.updateCloud(dt)
  }

  /** Watch the liftoff from inside the cleared site, clear of the scenery. */
  film(camera: THREE.Camera): void {
    const { x, y, z } = this.options.system.launcher
    camera.position.set(x - 11, y + 5, z - 18)
    this.options.system.positionAt(this.options.system.elapsed, this.at)
    camera.lookAt(x, this.at.y + 8, z)
  }

  dispose(): void {
    this.disposed = true
    this.unsubscribe()
    this.group.removeFromParent()
    for (const resource of this.disposables) resource.dispose()
  }

  private async load(): Promise<void> {
    const loader = this.options.loader ?? new ModelLoader()
    let scene: THREE.Object3D
    try {
      ;({ scene } = (await loader.load(MODEL)) as { scene: THREE.Object3D })
    } catch (error) {
      console.error('Missile launcher model failed to load', error)
      return
    }
    if (this.disposed) return
    scene.traverse((node) => {
      const mesh = node as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = mesh.receiveShadow = true
      this.track(mesh.geometry)
      this.track(mesh.material as THREE.Material)
    })
    this.parked = ROCKET_PARTS.map((name) =>
      scene.getObjectByName(name)!,
    ).filter(Boolean)
    for (const part of this.parked) {
      const copy = part.clone()
      copy.position.y -= NOZZLE_HEIGHT
      copy.traverse((node) => {
        const mesh = node as THREE.Mesh
        if (!mesh.isMesh) return
        const material = (mesh.material as THREE.Material).clone()
        ;(material as THREE.MeshStandardMaterial).fog = false
        mesh.material = this.track(material)
      })
      this.missile.add(copy)
    }
    const { x, y, z } = this.options.system.launcher
    scene.position.set(x, y, z)
    this.group.add(scene)
  }

  private updateMissile(dt: number): void {
    const { system } = this.options
    const flying = system.phase === 'liftoff' || system.phase === 'flight'
    this.missile.visible = flying
    for (const part of this.parked) part.visible = system.phase === 'ready'
    if (!flying) return
    system.positionAt(system.elapsed, this.at)
    system.positionAt(system.elapsed + 0.05, this.ahead)
    this.missile.position.copy(this.at)
    this.missile.position.y += NOZZLE_HEIGHT
    this.ahead.sub(this.at)
    if (this.ahead.lengthSq() > 1e-6) {
      this.missile.quaternion.setFromUnitVectors(UP, this.ahead.normalize())
    }
    this.sinceLastPuff += dt
    while (this.sinceLastPuff >= TRAIL_STEP) {
      this.sinceLastPuff -= TRAIL_STEP
      const puff = this.puffs[this.cursor++ % TRAIL_PUFFS]
      puff.age = 0
      puff.position.copy(this.missile.position).addScaledVector(this.ahead, -6)
      puff.position.x += Math.cos(this.cursor * GOLDEN) * 1.2
      puff.position.z += Math.sin(this.cursor * GOLDEN) * 1.2
    }
  }

  private updateTrail(dt: number): void {
    let alive = false
    for (let i = 0; i < TRAIL_PUFFS; i++) {
      const puff = this.puffs[i]
      puff.age += dt
      const left = Math.max(0, 1 - puff.age / TRAIL_LIFE)
      alive ||= left > 0
      this.dummy.position.copy(puff.position)
      this.dummy.rotation.set(i, i * GOLDEN, 0)
      this.dummy.scale.setScalar(left > 0 ? (1.5 + puff.age) * left ** 0.3 : 0)
      this.dummy.updateMatrix()
      this.trail.setMatrixAt(i, this.dummy.matrix)
      this.colour.lerpColors(TRAIL_BORN, TRAIL_OLD, Math.min(1, puff.age / 1.5))
      this.trail.setColorAt(i, this.colour)
    }
    this.trail.visible = alive
    if (!alive) return
    this.trail.instanceMatrix.needsUpdate = true
    this.trail.instanceColor!.needsUpdate = true
  }

  private readonly exploded = ({
    position,
  }: {
    position: { x: number; y: number; z: number }
  }) => {
    this.centre.set(position.x, position.y, position.z)
    this.cloudAge = 0
    this.addCrater()
  }

  /** A scorched disc laid on the relief. */
  private addCrater(): void {
    const radius = MISSILE.levelRadius * 0.8
    const geometry = new THREE.RingGeometry(0.1, radius, 32, 8).rotateX(
      -Math.PI / 2,
    )
    const vertices = geometry.getAttribute('position')
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i) + this.centre.x
      const z = vertices.getZ(i) + this.centre.z
      vertices.setXYZ(i, x, this.options.heightAt(x, z) + 0.12, z)
    }
    const material = new THREE.MeshBasicMaterial({
      color: 0x14100d,
      transparent: true,
      opacity: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    })
    const crater = new THREE.Mesh(this.track(geometry), this.track(material))
    this.group.add(crater)
  }

  private updateCloud(dt: number): void {
    if (this.cloudAge >= CLOUD_SECONDS) return
    const age = (this.cloudAge += dt)
    const { centre } = this

    const flash = 1 - age / FLASH_SECONDS
    this.flash.visible = flash > 0
    this.flash.position.copy(centre)
    this.flash.scale.setScalar(MISSILE.blastRadius * (1.6 - flash))
    ;(this.flash.material as THREE.MeshBasicMaterial).opacity = Math.max(
      0,
      flash,
    )
    const wave = age / RING_SECONDS
    this.ring.visible = wave < 1
    this.ring.position.copy(centre)
    this.ring.position.y += 2
    this.ring.scale.setScalar(4 + ease(wave) * MISSILE.blastRadius * 4)
    ;(this.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(
      0,
      1 - wave,
    )

    // Rises fast then slows; the cloud shrinks away over its last third.
    const height = 12 + ease(age / 7) * 70
    const spread = 9 + ease(age / 6) * 24
    const fade = Math.min(1, (CLOUD_SECONDS - age) / (CLOUD_SECONDS / 3))
    for (let i = 0; i < CLOUD; i++) {
      const turn = i * GOLDEN
      // Unrelated to the turn, or the cloud winds into a ribbon.
      const a = fraction(i * 0.754878)
      const b = fraction(i * 0.56984)
      let radius: number
      let y: number
      let size: number
      let heat = age
      if (i < STEM) {
        // The column keeps churning upwards.
        const up = fraction(a + age * 0.12)
        radius = (4 + b * 4) * (1 + (1 - up) ** 4 * 1.5)
        y = up * height
        size = 4 + b * 2.5
        heat = age + (1 - up)
      } else if (i < STEM + CAP) {
        // A rolling torus, filled in its middle and domed on top.
        const roll = b * Math.PI * 2 + age * 1.4
        const tube = spread * 0.42
        radius = Math.sqrt(a) * spread + Math.cos(roll) * tube * a
        y = height + Math.sin(roll) * tube * 0.7 + (1 - a) * tube
        size = 4.5 + fraction(i * 0.381966) * 4
        heat = age * (0.7 + a * 0.8)
      } else {
        radius = 6 + ease(age / 3) * MISSILE.blastRadius * (0.6 + a * 0.7)
        y = b * 4
        size = 3 + b * 3
        heat = age * 2.5
      }
      this.dummy.position.set(
        centre.x + Math.cos(turn) * radius,
        centre.y + y,
        centre.z + Math.sin(turn) * radius,
      )
      this.dummy.rotation.set(turn, turn * 0.5 + age * 0.3, 0)
      this.dummy.scale.setScalar(size * ease(age / 0.6) * fade)
      this.dummy.updateMatrix()
      this.cloud.setMatrixAt(i, this.dummy.matrix)
      // Shades facets apart: the cloud is unlit.
      heatAt(heat, this.colour).multiplyScalar(0.75 + 0.35 * b)
      this.cloud.setColorAt(i, this.colour)
    }
    this.cloud.visible = age < CLOUD_SECONDS
    this.cloud.instanceMatrix.needsUpdate = true
    this.cloud.instanceColor!.needsUpdate = true
  }

  private track<T extends { dispose(): void }>(resource: T): T {
    this.disposables.push(resource)
    return resource
  }
}
