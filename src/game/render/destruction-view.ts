/*
 * Shows what breaks: glass leaves a dark hole and rains shards, a shot lamp
 * post falls over, a small prop is crushed, a blast scatters it in pieces.
 * Purely visual: no gameplay state and no gameplay random draw.
 */
import * as THREE from 'three'
import { DESTRUCTIBLES } from '../data/destructibles.ts'
import { DESTRUCTION_EVENTS } from '../systems/destruction-system.ts'
import type { Box } from '../world/glass-panes.ts'
import type { Reshape } from './world-view.ts'

/** Instances of the broken panes: the hole, then what is left in the frame. */
const HOLES = 4096
/** Jagged glass left in the frame: `[along, up, width, height]` of the pane. */
const SLIVERS = [
  [0.1, 0.12, 0.2, 0.24],
  [0.38, 0.05, 0.14, 0.1],
  [0.85, 0.09, 0.3, 0.18],
  [0.04, 0.6, 0.08, 0.3],
  [0.93, 0.7, 0.14, 0.22],
  [0.22, 0.93, 0.28, 0.14],
  [0.68, 0.9, 0.12, 0.2],
]
const VOID = new THREE.Color(0x07090c)
const EDGE = new THREE.Color(0x6f97ad)
const SHARDS = 600
const SCORCHES = 40
const GLASS = new THREE.Color(0xbfe9ff)
const DEBRIS = new THREE.Color(0x4a4642)
const GRAVITY = 9.8
/** How long pieces stay on the ground before they are gone. */
const REST_SECONDS = 6
const FALL_SECONDS = 0.9
/** Share of its height a levelled structure keeps. */
const RUBBLE_HEIGHT = 0.1
/** Turns successive pieces away from each other, with no random draw. */
const GOLDEN = 2.399963

interface Vector {
  x: number
  y: number
  z: number
}

interface Piece {
  position: THREE.Vector3
  velocity: THREE.Vector3
  size: THREE.Vector3
  spin: number
  age: number
  /** Seconds left, 0 for a free slot. */
  life: number
}

export interface DestructionViewOptions {
  events: {
    on(name: string, listener: (fact: never) => void): () => void
  }
  world: {
    reshape(id: string, change: Reshape): void
    darken(id: string): void
    levelSites(x: number, z: number, radius: number): void
    deform(x: number, z: number, radius: number): void
  }
  lights: () => {
    remove(id: string): void
    flicker(id: string): void
    shatter(box: Box): void
  } | null
  heightAt: (x: number, z: number) => number
}

const UP = new THREE.Vector3(0, 1, 0)

/** `change`, applied around the foot of the instance. */
const around =
  (change: THREE.Matrix4): Reshape =>
  (foot) =>
    new THREE.Matrix4()
      .makeTranslation(foot)
      .multiply(change)
      .multiply(new THREE.Matrix4().makeTranslation(-foot.x, -foot.y, -foot.z))

export class DestructionView {
  readonly group = new THREE.Group()
  private readonly options: DestructionViewOptions
  private readonly unsubscribe: (() => void)[]
  private readonly box = new THREE.BoxGeometry(1, 1, 1)
  private readonly holes: THREE.InstancedMesh
  private readonly shards: THREE.InstancedMesh
  private readonly pieces: Piece[] = Array.from({ length: SHARDS }, () => ({
    position: new THREE.Vector3(),
    velocity: new THREE.Vector3(),
    size: new THREE.Vector3(),
    spin: 0,
    age: 0,
    life: 0,
  }))
  private readonly falling: { id: string; axis: THREE.Vector3; age: number }[] =
    []
  private holeCount = 0
  private readonly holesOf = new Map<string, number[]>()
  /** Props no longer standing: a hole where their glass was would float. */
  private readonly gone = new Set<string>()
  private cursor = 0
  /** Burnt ground of the latest craters, oldest first. */
  private readonly scorches: THREE.Mesh[] = []
  private readonly scorch = new THREE.MeshBasicMaterial({
    color: 0x14100d,
    transparent: true,
    opacity: 0.6,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  })
  private readonly dummy = new THREE.Object3D()

  constructor(options: DestructionViewOptions) {
    this.options = options
    this.holes = new THREE.InstancedMesh(
      this.box,
      new THREE.MeshLambertMaterial(),
      HOLES,
    )
    this.holes.count = 0
    this.shards = new THREE.InstancedMesh(
      this.box,
      new THREE.MeshLambertMaterial({ emissive: 0x1c2a33 }),
      SHARDS,
    )
    const hidden = new THREE.Matrix4().makeScale(0, 0, 0)
    for (let i = 0; i < SHARDS; i++) {
      this.shards.setMatrixAt(i, hidden)
      this.shards.setColorAt(i, GLASS)
    }
    // Pieces fly anywhere on the map: a cached bounding sphere would cull them.
    this.shards.frustumCulled = this.holes.frustumCulled = false
    this.group.add(this.holes, this.shards)

    const { events } = options
    this.unsubscribe = [
      events.on(DESTRUCTION_EVENTS.GLASS_BROKEN, this.glassBroken),
      events.on(DESTRUCTION_EVENTS.PROP_DAMAGED, this.damaged),
      events.on(DESTRUCTION_EVENTS.PROP_DESTROYED, this.destroyed),
      events.on(DESTRUCTION_EVENTS.AREA_LEVELLED, this.levelled),
      events.on(DESTRUCTION_EVENTS.GROUND_CRATERED, this.cratered),
    ]
  }

  update(dt: number): void {
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const post = this.falling[i]
      post.age += dt
      const progress = Math.min(1, post.age / FALL_SECONDS)
      // Slow to start, fast to land.
      this.options.world.reshape(
        post.id,
        around(
          new THREE.Matrix4().makeRotationAxis(
            post.axis,
            (Math.PI / 2 - 0.04) * progress ** 2,
          ),
        ),
      )
      if (progress === 1) this.falling.splice(i, 1)
    }

    let moved = false
    for (let i = 0; i < SHARDS; i++) {
      const piece = this.pieces[i]
      if (piece.life <= 0) continue
      moved = true
      piece.life -= dt
      const { position, velocity, size } = piece
      const floor =
        this.options.heightAt(position.x, position.z) + size.y / 2 + 0.01
      if (position.y > floor) {
        velocity.y -= GRAVITY * dt
        position.addScaledVector(velocity, dt)
        piece.age += dt
        if (position.y < floor) position.y = floor
      }
      this.dummy.position.copy(position)
      this.dummy.rotation.set(
        position.y > floor ? piece.age * piece.spin : 0,
        piece.spin,
        position.y > floor ? piece.age * piece.spin * 0.7 : 0,
      )
      this.dummy.scale.copy(size).multiplyScalar(piece.life > 0 ? 1 : 0)
      this.dummy.updateMatrix()
      this.shards.setMatrixAt(i, this.dummy.matrix)
    }
    if (moved) this.shards.instanceMatrix.needsUpdate = true
  }

  dispose(): void {
    for (const off of this.unsubscribe) off()
    this.group.removeFromParent()
    for (const mesh of this.scorches) mesh.geometry.dispose()
    this.scorch.dispose()
    this.box.dispose()
    for (const mesh of [this.holes, this.shards]) {
      ;(mesh.material as THREE.Material).dispose()
      mesh.dispose()
    }
  }

  private readonly glassBroken = ({
    structureId,
    box,
    direction,
  }: {
    structureId: string | null
    box: Box
    direction: Vector | null
  }) => {
    const [minx, miny, minz, maxx, maxy, maxz] = box
    const centre = new THREE.Vector3(minx + maxx, miny + maxy, minz + maxz)
    centre.multiplyScalar(0.5)
    const size = new THREE.Vector3(maxx - minx, maxy - miny, maxz - minz)
    if (!structureId || !this.gone.has(structureId)) {
      // Slightly proud of the pane, so that it covers the glass.
      this.addHole(structureId, centre, size.clone().addScalar(0.03), VOID)
      const wide = size.x >= size.z
      for (const [along, up, width, height] of SLIVERS) {
        const at = new THREE.Vector3(
          wide ? minx + size.x * along : centre.x,
          miny + size.y * up,
          wide ? centre.z : minz + size.z * along,
        )
        const sliver = new THREE.Vector3(
          wide ? size.x * width : size.x + 0.05,
          size.y * height,
          wide ? size.z + 0.05 : size.z * width,
        )
        this.addHole(structureId, at, sliver, EDGE)
      }
    }

    // Shards spill towards the shooter, all around after a blast.
    const push = direction
      ? new THREE.Vector3(-direction.x, 0, -direction.z).multiplyScalar(1.2)
      : new THREE.Vector3()
    const count = Math.min(40, 10 + Math.round((size.x + size.z) * size.y * 8))
    for (let i = 0; i < count; i++) {
      const piece = this.spawn(GLASS)
      const turn = i * GOLDEN
      piece.position.set(
        minx + size.x * ((i * 0.618) % 1),
        miny + size.y * ((i * 0.381) % 1),
        minz + size.z * ((i * 0.767) % 1),
      )
      piece.velocity
        .set(Math.cos(turn), (i % 5) * 0.3, Math.sin(turn))
        .multiplyScalar(direction ? 0.8 : 2.5)
        .add(push)
      const scale = 0.05 + (i % 4) * 0.025
      piece.size.set(scale, scale * 1.6, 0.015)
    }
    this.options.lights()?.shatter(box)
  }

  private addHole(
    structureId: string | null,
    position: THREE.Vector3,
    size: THREE.Vector3,
    color: THREE.Color,
  ) {
    const slot = this.holeCount % HOLES
    this.dummy.position.copy(position)
    this.dummy.rotation.set(0, 0, 0)
    this.dummy.scale.copy(size)
    this.dummy.updateMatrix()
    this.holes.setMatrixAt(slot, this.dummy.matrix)
    this.holes.setColorAt(slot, color)
    this.holes.count = Math.min(HOLES, ++this.holeCount)
    this.holes.instanceMatrix.needsUpdate = true
    this.holes.instanceColor!.needsUpdate = true
    if (!structureId) return
    const slots = this.holesOf.get(structureId)
    if (slots) slots.push(slot)
    else this.holesOf.set(structureId, [slot])
  }

  private readonly levelled = ({
    x,
    z,
    radius,
  }: {
    x: number
    z: number
    radius: number
  }) => {
    this.options.world.levelSites(x, z, radius)
  }

  private readonly cratered = ({
    x,
    z,
    radius,
  }: {
    x: number
    z: number
    radius: number
  }) => {
    this.options.world.deform(x, z, radius)
    const geometry = new THREE.RingGeometry(0.05, radius * 0.85, 24, 5).rotateX(
      -Math.PI / 2,
    )
    const vertices = geometry.getAttribute('position')
    for (let i = 0; i < vertices.count; i++) {
      const vx = vertices.getX(i) + x
      const vz = vertices.getZ(i) + z
      vertices.setXYZ(i, vx, this.options.heightAt(vx, vz) + 0.06, vz)
    }
    const mesh = new THREE.Mesh(geometry, this.scorch)
    this.group.add(mesh)
    this.scorches.push(mesh)
    if (this.scorches.length <= SCORCHES) return
    const oldest = this.scorches.shift()!
    oldest.removeFromParent()
    oldest.geometry.dispose()
  }

  private readonly damaged = ({ structureId }: { structureId: string }) => {
    this.options.lights()?.flicker(structureId)
  }

  private readonly destroyed = ({
    structureId,
    definitionId,
    cause,
    direction,
  }: {
    structureId: string
    definitionId: string
    cause: 'shot' | 'blast' | 'collapse'
    direction: Vector | null
  }) => {
    this.options.lights()?.remove(structureId)
    this.gone.add(structureId)
    const hidden = new THREE.Matrix4().makeScale(0, 0, 0)
    for (const slot of this.holesOf.get(structureId) ?? []) {
      this.holes.setMatrixAt(slot, hidden)
      this.holes.instanceMatrix.needsUpdate = true
    }
    const { world } = this.options
    world.darken(structureId)
    if (cause === 'shot' && DESTRUCTIBLES[definitionId]?.topples) {
      const away = new THREE.Vector3(direction!.x, 0, direction!.z).normalize()
      const axis = new THREE.Vector3().crossVectors(UP, away)
      this.falling.push({ id: structureId, axis, age: 0 })
      return
    }
    if (cause === 'collapse') {
      this.collapse(structureId)
      return
    }
    const flat = cause === 'blast' ? 0 : 0.2
    const crush = new THREE.Matrix4().makeScale(
      cause === 'blast' ? 0 : 1.1,
      flat,
      cause === 'blast' ? 0 : 1.1,
    )
    let burst = false
    world.reshape(structureId, (foot) => {
      if (!burst) this.burst(foot, cause === 'blast' ? 60 : 14)
      burst = true
      return around(crush)(foot)
    })
  }

  /** Squashes every part towards the ground: a heap of rubble. */
  private collapse(structureId: string) {
    const squash = new THREE.Matrix4().makeScale(1, RUBBLE_HEIGHT, 1)
    let burst = false
    this.options.world.reshape(structureId, (foot) => {
      if (!burst) this.burst(foot, 40)
      burst = true
      const ground = this.options.heightAt(foot.x, foot.z)
      return around(squash)(new THREE.Vector3(foot.x, ground, foot.z))
    })
  }

  private burst(from: THREE.Vector3, count: number) {
    for (let i = 0; i < count; i++) {
      const piece = this.spawn(DEBRIS)
      const turn = i * GOLDEN
      piece.position.set(from.x, from.y + 0.3 + (i % 7) * 0.2, from.z)
      piece.velocity
        .set(Math.cos(turn), 1 + (i % 4) * 0.6, Math.sin(turn))
        .multiplyScalar(1 + (i % 3))
      const scale = 0.08 + (i % 5) * 0.05
      piece.size.set(scale, scale * 0.7, scale * 1.3)
    }
  }

  /** Next slot of the pool: the oldest pieces give way to new ones. */
  private spawn(color: THREE.Color): Piece {
    const index = this.cursor++ % SHARDS
    this.shards.setColorAt(index, color)
    this.shards.instanceColor!.needsUpdate = true
    const piece = this.pieces[index]
    piece.life = REST_SECONDS
    piece.age = 0
    piece.spin = 2 + (index % 9)
    return piece
  }
}
