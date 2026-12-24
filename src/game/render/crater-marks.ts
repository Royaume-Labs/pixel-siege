/*
 * What a blast leaves on the ground: the bare floor of the crater, the marks
 * around it and the pieces thrown out, all after the surface that was hit.
 * The marks of the oldest blasts make way for the new ones.
 */
import * as THREE from 'three'

import {
  CRATER_LOOKS,
  CRATER_TUNING,
  type CraterSurface,
} from '../data/craters.ts'

/** Metres covered by one floor texture. */
const TILE = 2
const SEGMENTS = 24
const RINGS = 6
/** Colours standing in for the textures, without assets. */
const FLAT: Record<CraterSurface, number> = {
  soil: 0x3a2c20,
  sand: 0x8a744c,
  snow: 0x9a9a9e,
  asphalt: 0x2a2a2c,
  concrete: 0x6a6660,
}

export interface Crater {
  x: number
  z: number
  radius: number
  surface: CraterSurface
}

interface CraterMarksOptions {
  heightAt: (x: number, z: number) => number
  texture?: (name: string) => THREE.Texture
}

interface Layer {
  floor: THREE.MeshBasicMaterial
  marks: THREE.MeshBasicMaterial
  rubble: THREE.InstancedMesh
  next: number
}

export class CraterMarks {
  readonly group = new THREE.Group()
  readonly #options: CraterMarksOptions
  readonly #layers = new Map<CraterSurface, Layer>()
  /** Meshes of each blast, oldest first. */
  readonly #blasts: THREE.Mesh[][] = []
  readonly #box = new THREE.BoxGeometry(1, 1, 1)
  readonly #dummy = new THREE.Object3D()

  constructor(options: CraterMarksOptions) {
    this.#options = options
    this.group.name = 'craters'
  }

  add({ x, z, radius, surface }: Crater): void {
    const layer = this.#layer(surface)
    const floor = this.#disc(x, z, radius * 0.75, 0.04, layer.floor, false)
    const marks = this.#disc(x, z, radius * 1.3, 0.07, layer.marks, true)
    this.#blasts.push([floor, marks])
    this.#scatter(layer, x, z, radius)
    if (this.#blasts.length <= CRATER_TUNING.kept) return
    for (const mesh of this.#blasts.shift()!) {
      mesh.removeFromParent()
      mesh.geometry.dispose()
    }
  }

  dispose(): void {
    for (const blast of this.#blasts) {
      for (const mesh of blast) mesh.geometry.dispose()
    }
    this.#blasts.length = 0
    for (const { floor, marks, rubble } of this.#layers.values()) {
      floor.dispose()
      marks.dispose()
      ;(rubble.material as THREE.Material).dispose()
      rubble.dispose()
    }
    this.#layers.clear()
    this.#box.dispose()
    this.group.clear()
  }

  /**
   * A disc draped on the ground, fading towards its edge. A decal shows its
   * texture once, a floor repeats it.
   */
  #disc(
    x: number,
    z: number,
    radius: number,
    lift: number,
    material: THREE.Material,
    decal: boolean,
  ) {
    const geometry = new THREE.RingGeometry(
      0.01,
      radius,
      SEGMENTS,
      RINGS,
    ).rotateX(-Math.PI / 2)
    const position = geometry.getAttribute('position')
    const uv = geometry.getAttribute('uv')
    const colours = new Float32Array(position.count * 4)
    for (let i = 0; i < position.count; i++) {
      const dx = position.getX(i)
      const dz = position.getZ(i)
      const share = Math.hypot(dx, dz) / radius
      const y = this.#options.heightAt(x + dx, z + dz) + lift
      position.setXYZ(i, x + dx, y, z + dz)
      if (decal) uv.setXY(i, 0.5 + dx / (2 * radius), 0.5 - dz / (2 * radius))
      else uv.setXY(i, (x + dx) / TILE, (z + dz) / TILE)
      colours.set([1, 1, 1, Math.min(1, (1 - share) * 2)], i * 4)
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 4))
    const mesh = new THREE.Mesh(geometry, material)
    this.group.add(mesh)
    return mesh
  }

  #scatter(layer: Layer, x: number, z: number, radius: number) {
    const { rubble } = layer
    for (let i = 0; i < CRATER_TUNING.rubblePerBlast; i++) {
      const angle = Math.random() * Math.PI * 2
      const away = radius * (0.6 + Math.random() * 0.6)
      const px = x + Math.cos(angle) * away
      const pz = z + Math.sin(angle) * away
      const size = 0.1 + Math.random() * 0.25
      this.#dummy.position.set(
        px,
        this.#options.heightAt(px, pz) + size * 0.3,
        pz,
      )
      this.#dummy.rotation.set(
        Math.random(),
        Math.random() * Math.PI,
        Math.random(),
      )
      this.#dummy.scale.set(size, size * 0.6, size * 0.8)
      this.#dummy.updateMatrix()
      rubble.setMatrixAt(layer.next, this.#dummy.matrix)
      layer.next = (layer.next + 1) % rubble.instanceMatrix.count
      rubble.count = Math.min(rubble.count + 1, rubble.instanceMatrix.count)
    }
    rubble.instanceMatrix.needsUpdate = true
  }

  #layer(surface: CraterSurface): Layer {
    let layer = this.#layers.get(surface)
    if (layer) return layer
    const look = CRATER_LOOKS[surface]
    const { texture } = this.#options
    const skin = (name: string, tint: number) =>
      texture ? { map: texture(name), color: tint } : { color: FLAT[surface] }
    const overlay = (name: string, tint: number, opacity: number) =>
      new THREE.MeshBasicMaterial({
        ...skin(name, tint),
        vertexColors: true,
        transparent: true,
        opacity,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      })
    const rubble = new THREE.InstancedMesh(
      this.#box,
      new THREE.MeshLambertMaterial(skin(look.rubble, 0xffffff)),
      CRATER_TUNING.kept * CRATER_TUNING.rubblePerBlast,
    )
    rubble.count = 0
    rubble.frustumCulled = false
    layer = {
      floor: overlay(look.floor, 0x9a9a9a, 0.95),
      marks: overlay(look.marks, 0x8a8480, 0.8),
      rubble,
      next: 0,
    }
    this.#layers.set(surface, layer)
    this.group.add(rubble)
    return layer
  }
}
