/* Blood spray and its stains on the ground. */
import * as THREE from 'three'

const DROPS = 900
const STAINS = 80
const GRAVITY = 14
const STAIN_LIFE = 12
const BLOOD = [0x8a0f0c, 0x6a0806, 0xa81410]

interface Drop {
  position: THREE.Vector3
  velocity: THREE.Vector3
  life: number
  size: number
  floor: number
  stains: boolean
}

interface Stain {
  position: THREE.Vector3
  life: number
  size: number
}

export class GoreEffects {
  readonly group = new THREE.Group()
  #box = new THREE.BoxGeometry(1, 1, 1)
  #drops: Drop[] = []
  #stains: Stain[] = []
  #cubes: THREE.InstancedMesh
  #patches: THREE.InstancedMesh
  #nextDrop = 0
  #nextStain = 0
  #dummy = new THREE.Object3D()
  #tint = new THREE.Color()
  #bloody = true

  constructor() {
    this.group.name = 'gore'
    this.#cubes = this.#instances(DROPS, new THREE.MeshBasicMaterial())
    this.#patches = this.#instances(
      STAINS,
      new THREE.MeshBasicMaterial({ color: 0x4a0605 }),
    )
    for (let i = 0; i < DROPS; i++) {
      this.#drops.push({
        position: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        life: 0,
        size: 0,
        floor: 0,
        stains: false,
      })
    }
    for (let i = 0; i < STAINS; i++) {
      this.#stains.push({ position: new THREE.Vector3(), life: 0, size: 0 })
    }
  }

  /** Whether hits bleed at all. */
  set bloody(bloody: boolean) {
    this.#bloody = bloody
    this.#patches.visible = bloody
  }

  /** Cubes thrown from `from` along `push`. */
  spray(
    from: THREE.Vector3,
    push: THREE.Vector3,
    floor: number,
    count: number,
  ) {
    if (!this.#bloody) return
    for (let i = 0; i < count; i++) {
      const at = this.#nextDrop
      this.#nextDrop = (at + 1) % DROPS
      const drop = this.#drops[at]
      drop.position.copy(from)
      drop.velocity.set(
        push.x + (Math.random() - 0.5) * 4,
        push.y + Math.random() * 3.5,
        push.z + (Math.random() - 0.5) * 4,
      )
      drop.life = 0.6 + Math.random() * 0.8
      drop.floor = floor
      drop.size = 0.03 + Math.random() * 0.04
      drop.stains = i % 11 === 1
      this.#cubes.setColorAt(at, this.#tint.set(BLOOD[i % BLOOD.length]!))
    }
    if (this.#cubes.instanceColor) this.#cubes.instanceColor.needsUpdate = true
  }

  update(dt: number) {
    this.#moveDrops(dt)
    let moved = false
    this.#stains.forEach((stain, at) => {
      if (stain.life <= 0) return
      moved = true
      stain.life -= dt
      const size = stain.size * Math.min(1, Math.max(0, stain.life / 2))
      this.#place(this.#patches, at, stain.position, size, 0.02, size)
    })
    if (moved) this.#patches.instanceMatrix.needsUpdate = true
  }

  dispose() {
    this.group.removeFromParent()
    this.group.clear()
    for (const mesh of [this.#cubes, this.#patches]) {
      mesh.dispose()
      ;(mesh.material as THREE.Material).dispose()
    }
    this.#box.dispose()
  }

  #instances(count: number, material: THREE.Material) {
    const mesh = new THREE.InstancedMesh(this.#box, material, count)
    mesh.frustumCulled = false
    this.#dummy.scale.setScalar(0)
    this.#dummy.updateMatrix()
    for (let i = 0; i < count; i++) {
      mesh.setMatrixAt(i, this.#dummy.matrix)
    }
    this.group.add(mesh)
    return mesh
  }

  #place(
    mesh: THREE.InstancedMesh,
    at: number,
    position: THREE.Vector3,
    x: number,
    y: number,
    z: number,
  ) {
    this.#dummy.position.copy(position)
    this.#dummy.scale.set(x, y, z)
    this.#dummy.updateMatrix()
    mesh.setMatrixAt(at, this.#dummy.matrix)
  }

  #moveDrops(dt: number) {
    let moved = false
    this.#drops.forEach((drop, at) => {
      if (drop.life <= 0) return
      moved = true
      drop.life -= dt
      drop.velocity.y -= GRAVITY * dt
      drop.position.addScaledVector(drop.velocity, dt)
      if (drop.position.y <= drop.floor) {
        drop.position.y = drop.floor
        drop.velocity.set(0, 0, 0)
        if (drop.stains) this.#stain(drop)
        drop.stains = false
      }
      const size = drop.life > 0 ? drop.size : 0
      this.#place(this.#cubes, at, drop.position, size, size, size)
    })
    if (moved) this.#cubes.instanceMatrix.needsUpdate = true
  }

  #stain(drop: Drop) {
    const stain = this.#stains[this.#nextStain]
    this.#nextStain = (this.#nextStain + 1) % STAINS
    stain.position.copy(drop.position).y += 0.012
    stain.size = 0.15 + Math.random() * 0.3
    stain.life = STAIN_LIFE
  }
}
