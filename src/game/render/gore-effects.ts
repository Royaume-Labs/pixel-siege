/* Blood spray, stains and the pieces torn off the monsters. */
import * as THREE from 'three'

import type { Cut } from './dismember.ts'

const DROPS = 900
const STAINS = 80
const PIECES = 30
const GRAVITY = 14
const PIECE_LIFE = 6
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

interface Piece {
  mesh: THREE.Mesh
  velocity: THREE.Vector3
  spin: THREE.Vector3
  life: number
  floor: number
}

interface Stain {
  position: THREE.Vector3
  life: number
  size: number
}

export class GoreEffects {
  readonly group = new THREE.Group()
  /** Shared by every loose piece. */
  readonly material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.8,
  })
  /** Inside of the wounds. */
  readonly inside = new THREE.MeshBasicMaterial({ color: 0x2a0303 })
  #box = new THREE.BoxGeometry(1, 1, 1)
  #drops: Drop[] = []
  #stains: Stain[] = []
  #pieces: Piece[] = []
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

  /** Without blood only bits of what was hit fly, and nothing stains. */
  set bloody(bloody: boolean) {
    this.#bloody = bloody
    this.inside.color.setHex(bloody ? 0x2a0303 : 0x14141a)
    this.#patches.visible = bloody
  }

  /** The box of the dark cores, shared with the models. */
  get box() {
    return this.#box
  }

  /** Cubes thrown from `from` along `push`. */
  spray(
    from: THREE.Vector3,
    push: THREE.Vector3,
    floor: number,
    count: number,
    colours: readonly THREE.Color[] = [],
    bleeds = true,
  ) {
    const bloody = this.#bloody && bleeds
    if (!bloody && colours.length === 0) return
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
      // Half blood, half bits of what was hit.
      const bit = colours.length > 0 && (!bloody || i % 2 === 0)
      drop.size = bit ? 0.07 : 0.03 + Math.random() * 0.04
      drop.stains = !bit && i % 11 === 1
      this.#cubes.setColorAt(
        at,
        bit
          ? colours[Math.floor(Math.random() * colours.length)]
          : this.#tint.set(BLOOD[i % BLOOD.length]),
      )
    }
    if (this.#cubes.instanceColor) this.#cubes.instanceColor.needsUpdate = true
  }

  /** Lets the pieces of a cut fly off along `push`. */
  throw(cut: Cut, push: THREE.Vector3, floor: number) {
    for (const mesh of cut.pieces) {
      mesh.castShadow = true
      this.group.add(mesh)
      this.#pieces.push({
        mesh,
        floor,
        life: PIECE_LIFE,
        velocity: push
          .clone()
          .add(new THREE.Vector3(0, 2 + Math.random() * 1.5, 0)),
        spin: new THREE.Vector3()
          .randomDirection()
          .multiplyScalar(4 + Math.random() * 5),
      })
    }
    while (this.#pieces.length > PIECES) this.#drop(0)
    this.spray(cut.centre, push, floor, 40, cut.colours)
  }

  update(dt: number) {
    this.#moveDrops(dt)
    for (let i = this.#pieces.length - 1; i >= 0; i--) {
      const piece = this.#pieces[i]
      piece.life -= dt
      if (piece.life <= 0) {
        this.#drop(i)
        continue
      }
      const { mesh, velocity, spin } = piece
      velocity.y -= GRAVITY * dt
      mesh.position.addScaledVector(velocity, dt)
      mesh.rotation.x += spin.x * dt
      mesh.rotation.y += spin.y * dt
      mesh.rotation.z += spin.z * dt
      if (mesh.position.y < piece.floor + 0.1) {
        mesh.position.y = piece.floor + 0.1
        velocity.set(velocity.x * 0.5, -velocity.y * 0.25, velocity.z * 0.5)
        spin.multiplyScalar(0.5)
      }
      mesh.scale.setScalar(Math.min(1, piece.life))
    }
    this.#stains.forEach((stain, at) => {
      if (stain.life <= 0) return
      stain.life -= dt
      const size = stain.size * Math.min(1, Math.max(0, stain.life / 2))
      this.#place(this.#patches, at, stain.position, size, 0.02, size)
    })
    this.#patches.instanceMatrix.needsUpdate = true
  }

  dispose() {
    while (this.#pieces.length) this.#drop(0)
    this.group.removeFromParent()
    this.group.clear()
    for (const mesh of [this.#cubes, this.#patches]) {
      mesh.dispose()
      ;(mesh.material as THREE.Material).dispose()
    }
    this.#box.dispose()
    this.material.dispose()
    this.inside.dispose()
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
    this.#drops.forEach((drop, at) => {
      if (drop.life <= 0) return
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
    this.#cubes.instanceMatrix.needsUpdate = true
  }

  #stain(drop: Drop) {
    const stain = this.#stains[this.#nextStain]
    this.#nextStain = (this.#nextStain + 1) % STAINS
    stain.position.copy(drop.position).y += 0.012
    stain.size = 0.15 + Math.random() * 0.3
    stain.life = STAIN_LIFE
  }

  #drop(index: number) {
    const [piece] = this.#pieces.splice(index, 1)
    this.group.remove(piece.mesh)
    piece.mesh.geometry.dispose()
  }
}
