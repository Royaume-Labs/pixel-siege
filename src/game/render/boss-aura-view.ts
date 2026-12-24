/*
 * Electric aura of the mega bosses: jagged arcs redrawn around the body and a
 * faint glow. Read-only over the objects it is given.
 */
import * as THREE from 'three'

export interface AuraSource {
  id: number
  alive: boolean
  stage: number
  position: { x: number; y: number; z: number }
  radius: number
  height: number
  definition: { boss: { aura: number } }
}

const ARCS = 14
const SEGMENTS = 5
/** Seconds between two shapes of the arcs. */
const FLICKER = 0.06

interface Aura {
  group: THREE.Group
  bolts: THREE.InstancedMesh
  glow: THREE.Mesh
}

/** Width of a bolt, in metres. */
const THICKNESS = 0.07
const UP = new THREE.Vector3(0, 1, 0)

export class BossAuraView {
  readonly group = new THREE.Group()
  #auras = new Map<number, Aura>()
  #shell = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true)
  #box = new THREE.BoxGeometry(1, 1, 1)
  #matrix = new THREE.Matrix4()
  #turn = new THREE.Quaternion()
  #from = new THREE.Vector3()
  #to = new THREE.Vector3()
  #middle = new THREE.Vector3()
  #size = new THREE.Vector3()
  #time = 0
  #next = 0

  constructor() {
    this.group.name = 'boss-auras'
  }

  update(dt: number, bosses: readonly AuraSource[]) {
    this.#time += dt
    const redraw = this.#time >= this.#next
    if (redraw) this.#next = this.#time + FLICKER
    for (const boss of bosses) {
      if (!boss.alive) continue
      let aura = this.#auras.get(boss.id)
      const created = !aura
      aura ??= this.#create(boss)
      const { x, y, z } = boss.position
      aura.group.position.set(x, y, z)
      // Wider at each stage.
      const spread = 1 + boss.stage * 0.2
      aura.group.scale.set(spread, 1, spread)
      const pulse = 1 + Math.sin(this.#time * 8) * 0.05
      const width = boss.radius * 1.5 * pulse
      aura.glow.scale.set(width, boss.height * 1.1 * pulse, width)
      if (redraw || created) this.#shape(aura.bolts, boss)
    }
    for (const [id, aura] of this.#auras) {
      if (bosses.some((boss) => boss.id === id && boss.alive)) continue
      this.#remove(id, aura)
    }
  }

  dispose() {
    for (const [id, aura] of this.#auras) this.#remove(id, aura)
    this.#shell.dispose()
    this.#box.dispose()
    this.group.removeFromParent()
  }

  #create({ id, height, definition }: AuraSource) {
    const color = definition.boss.aura
    const additive = {
      color,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }
    const glow = new THREE.Mesh(
      this.#shell,
      new THREE.MeshBasicMaterial({
        ...additive,
        opacity: 0.18,
        side: THREE.DoubleSide,
      }),
    )
    glow.position.y = height / 2
    // Solid, so that the bolts stay visible against a bright sky.
    const bolts = new THREE.InstancedMesh(
      this.#box,
      new THREE.MeshBasicMaterial({ color }),
      ARCS * SEGMENTS,
    )
    bolts.frustumCulled = false
    const group = new THREE.Group().add(glow, bolts)
    this.group.add(group)
    const aura = { group, bolts, glow }
    this.#auras.set(id, aura)
    return aura
  }

  /** Bolts climbing the body in a zigzag. */
  #shape(bolts: THREE.InstancedMesh, { radius, height }: AuraSource) {
    let index = 0
    for (let arc = 0; arc < ARCS; arc++) {
      let angle = Math.random() * Math.PI * 2
      let y = Math.random() * height * 0.7
      this.#point(this.#from, angle, y, radius)
      for (let segment = 0; segment < SEGMENTS; segment++) {
        angle += (Math.random() - 0.5) * 0.9
        y += (height / SEGMENTS) * Math.random() * 0.8
        this.#point(this.#to, angle, y, radius)
        this.#middle.addVectors(this.#from, this.#to).multiplyScalar(0.5)
        this.#to.sub(this.#from)
        this.#size.set(THICKNESS, this.#to.length(), THICKNESS)
        this.#turn.setFromUnitVectors(UP, this.#to.normalize())
        this.#matrix.compose(this.#middle, this.#turn, this.#size)
        bolts.setMatrixAt(index++, this.#matrix)
        this.#point(this.#from, angle, y, radius)
      }
    }
    bolts.instanceMatrix.needsUpdate = true
  }

  #point(target: THREE.Vector3, angle: number, y: number, radius: number) {
    const reach = radius * (1.2 + Math.random() * 0.6)
    target.set(Math.cos(angle) * reach, y, Math.sin(angle) * reach)
  }

  #remove(id: number, aura: Aura) {
    this.group.remove(aura.group)
    aura.bolts.dispose()
    ;(aura.bolts.material as THREE.Material).dispose()
    ;(aura.glow.material as THREE.Material).dispose()
    this.#auras.delete(id)
  }
}
