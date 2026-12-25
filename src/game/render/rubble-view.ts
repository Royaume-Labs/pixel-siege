/*
 * What is left of broken buildings: the cells still standing, and the ones that
 * came down, which fall, tip over, raise dust and stay where they land. Purely
 * visual: scatter comes from the golden angle, never from the gameplay RNG.
 */
import * as THREE from 'three'
import {
  FRACTURE_EVENTS,
  type Cell,
  type Fracture,
} from '../systems/fracture-system.ts'
import { worldTextured } from './surfaces.ts'

const GOLDEN = 2.399963
const GRAVITY = 14
const RUBBLE = 9000
const DUST = 500
const DUST_LIFE = 3.5
/** Share of its size a fallen cell keeps: it breaks on the way down. */
const BROKEN = 0.72

interface Piece {
  position: THREE.Vector3
  velocity: THREE.Vector3
  size: THREE.Vector3
  rotation: THREE.Euler
  spin: THREE.Vector3
  /** Seconds it still hangs on before letting go. */
  delay: number
  falling: boolean
}

export interface RubbleViewOptions {
  events: {
    on(name: string, listener: (fact: never) => void): () => void
  }
  heightAt: (x: number, z: number) => number
  colors: Readonly<Record<string, THREE.ColorRepresentation>>
  /** Masonry drawn on the cells; absent without assets. */
  texture?: THREE.Texture
}

const fraction = (n: number) => n - Math.floor(n)

export class RubbleView {
  readonly group = new THREE.Group()
  #options: RubbleViewOptions
  #unsubscribe: () => void
  #box = new THREE.BoxGeometry(1, 1, 1)
  #material = new THREE.MeshLambertMaterial()
  #dustMaterial = new THREE.MeshBasicMaterial({
    color: 0xb8aa96,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  })
  #wrecks = new Map<string, THREE.InstancedMesh[]>()
  /** Dark openings, so that what stands still reads as a building. */
  #glass = new THREE.MeshBasicMaterial({ color: 0x1a222c })
  #rubble: THREE.InstancedMesh
  #pieces: Piece[] = []
  #cursor = 0
  #dust: THREE.InstancedMesh
  #puffs = Array.from({ length: DUST }, () => ({
    at: new THREE.Vector3(),
    age: DUST_LIFE,
    size: 0,
  }))
  #puff = 0
  #dummy = new THREE.Object3D()
  #colour = new THREE.Color()

  constructor(options: RubbleViewOptions) {
    this.#options = options
    if (options.texture) worldTextured(this.#material, options.texture)
    this.#rubble = this.#mesh(RUBBLE, this.#material)
    this.#rubble.count = 0
    this.#dust = this.#mesh(DUST, this.#dustMaterial)
    this.#dust.visible = false
    this.#unsubscribe = options.events.on(
      FRACTURE_EVENTS.FRACTURED,
      this.#fractured,
    )
  }

  update(dt: number) {
    this.#updatePieces(dt)
    this.#updateDust(dt)
  }

  dispose() {
    this.#unsubscribe()
    this.group.removeFromParent()
    this.#box.dispose()
    this.#material.dispose()
    this.#dustMaterial.dispose()
    this.#glass.dispose()
    const wrecks = [...this.#wrecks.values()].flat()
    for (const mesh of [this.#rubble, this.#dust, ...wrecks]) {
      mesh.dispose()
    }
  }

  #mesh(count: number, material: THREE.Material) {
    const mesh = new THREE.InstancedMesh(this.#box, material, count)
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = material === this.#material
    this.group.add(mesh)
    return mesh
  }

  #tint(kind: string, seed: number) {
    const { colors } = this.#options
    // Shades tell neighbouring cells apart, like broken masonry.
    return this.#colour
      .set(colors[kind] ?? colors.wall)
      .multiplyScalar(0.82 + 0.3 * fraction(seed * 0.618))
  }

  #place(
    mesh: THREE.InstancedMesh,
    index: number,
    position: THREE.Vector3,
    size: THREE.Vector3,
    rotation?: THREE.Euler,
  ) {
    this.#dummy.position.copy(position)
    this.#dummy.scale.copy(size)
    if (rotation) this.#dummy.rotation.copy(rotation)
    else this.#dummy.rotation.set(0, 0, 0)
    this.#dummy.updateMatrix()
    mesh.setMatrixAt(index, this.#dummy.matrix)
  }

  #fractured = ({ id, kept, fallen, x, z }: Fracture) => {
    for (const old of this.#wrecks.get(id) ?? []) {
      old.removeFromParent()
      old.dispose()
    }
    const mesh = this.#mesh(Math.max(1, kept.length), this.#material)
    mesh.count = kept.length
    for (const [i, cell] of kept.entries()) {
      this.#place(mesh, i, centre(cell), sizeOf(cell))
      mesh.setColorAt(i, this.#tint(cell.kind, i))
    }
    mesh.computeBoundingSphere()
    this.#wrecks.set(id, [mesh, this.#windows(kept)])
    for (const [i, cell] of fallen.entries()) this.#drop(cell, i, x, z)
    this.#rubble.instanceColor!.needsUpdate = fallen.length > 0
  }

  /** One cell in two of every other floor keeps its window. */
  #windows(kept: readonly Cell[]) {
    const lit = kept.filter(
      (c) =>
        c.kind === 'wall' &&
        c.maxy - c.miny > 1 &&
        Math.floor((c.miny + 0.5) / 2) % 2 === 1 &&
        Math.floor((c.minx + c.minz + 0.5) / 2) % 2 === 0,
    )
    const mesh = this.#mesh(Math.max(1, lit.length), this.#glass)
    mesh.count = lit.length
    for (const [i, cell] of lit.entries()) {
      const size = sizeOf(cell)
      // Proud of the two faces across the longer side of the cell.
      if (size.x >= size.z) {
        size.set(size.x * 0.5, size.y * 0.55, size.z + 0.06)
      } else size.set(size.x + 0.06, size.y * 0.55, size.z * 0.5)
      this.#place(mesh, i, centre(cell), size)
    }
    mesh.computeBoundingSphere()
    return mesh
  }

  /** Thrown a little away from the blast, the higher ones later. */
  #drop(cell: Cell, i: number, x: number, z: number) {
    const position = centre(cell)
    const slot = this.#cursor++ % RUBBLE
    const away = new THREE.Vector3(position.x - x, 0, position.z - z)
    const near = 1 / (1 + away.length() * 0.15)
    away.normalize().multiplyScalar(2 + 7 * near)
    const turn = i * GOLDEN
    away.x += Math.cos(turn) * 1.5
    away.z += Math.sin(turn) * 1.5
    const ground = this.#options.heightAt(position.x, position.z)
    const height = position.y - ground
    this.#pieces[slot] = {
      position,
      velocity: away.setY(near * 6 * fraction(i * 0.381)),
      size: sizeOf(cell).multiplyScalar(BROKEN),
      rotation: new THREE.Euler(),
      spin: new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn)).multiplyScalar(
        1.5 + 2 * fraction(i * 0.77),
      ),
      delay: height * 0.05 + 0.25 * fraction(i * 0.29),
      falling: true,
    }
    this.#rubble.count = Math.min(
      RUBBLE,
      Math.max(this.#rubble.count, slot + 1),
    )
    this.#rubble.setColorAt(slot, this.#tint(cell.kind, i))
    const piece = this.#pieces[slot]
    this.#place(this.#rubble, slot, piece.position, piece.size)
    this.#rubble.instanceMatrix.needsUpdate = true
  }

  #updatePieces(dt: number) {
    let moved = false
    for (const [slot, piece] of this.#pieces.entries()) {
      if (!piece?.falling) continue
      if (piece.delay > 0) {
        piece.delay -= dt
        continue
      }
      moved = true
      const { position, velocity, size, rotation, spin } = piece
      velocity.y -= GRAVITY * dt
      position.addScaledVector(velocity, dt)
      rotation.x += spin.x * dt
      rotation.z += spin.z * dt
      // It comes to rest on its thinnest side, heaped a little.
      const flat = Math.min(size.x, size.y, size.z)
      const floor =
        this.#options.heightAt(position.x, position.z) +
        flat / 2 +
        fraction(slot * 0.618) * 0.5
      if (position.y <= floor && velocity.y < 0) {
        position.y = floor
        piece.falling = false
        rotation.set(
          quarter(rotation.x) + (fraction(slot * 0.29) - 0.5) * 0.5,
          slot * GOLDEN,
          quarter(rotation.z) + (fraction(slot * 0.77) - 0.5) * 0.5,
        )
        if (slot % 3 === 0) this.#raise(position, Math.max(size.x, size.z))
      }
      this.#place(this.#rubble, slot, position, size, rotation)
    }
    if (moved) this.#rubble.instanceMatrix.needsUpdate = true
  }

  #raise(at: THREE.Vector3, size: number) {
    const puff = this.#puffs[this.#puff++ % DUST]
    puff.at.copy(at)
    puff.age = 0
    puff.size = size
  }

  #updateDust(dt: number) {
    let alive = false
    const size = new THREE.Vector3()
    for (const [i, puff] of this.#puffs.entries()) {
      puff.age += dt
      const share = Math.min(1, puff.age / DUST_LIFE)
      alive ||= share < 1
      // Swells fast, then thins out to nothing.
      size.setScalar(
        puff.size * (0.6 + 2 * Math.sqrt(share)) * (1 - share ** 3),
      )
      this.#dummy.position.copy(puff.at).y += share * 1.5
      this.#dummy.rotation.set(i, i * GOLDEN, 0)
      this.#dummy.scale.copy(size)
      this.#dummy.updateMatrix()
      this.#dust.setMatrixAt(i, this.#dummy.matrix)
    }
    this.#dust.visible = alive
    if (alive) this.#dust.instanceMatrix.needsUpdate = true
  }
}

const quarter = (angle: number) =>
  Math.round(angle / (Math.PI / 2)) * (Math.PI / 2)

const centre = (c: Cell) =>
  new THREE.Vector3(
    (c.minx + c.maxx) / 2,
    (c.miny + c.maxy) / 2,
    (c.minz + c.maxz) / 2,
  )

const sizeOf = (c: Cell) =>
  new THREE.Vector3(c.maxx - c.minx, c.maxy - c.miny, c.maxz - c.minz)
