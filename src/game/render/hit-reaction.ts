/*
 * What a monster shows when struck: its body flashes and is squashed for a
 * moment, and blood (or sparks) flies out of it.
 */
import * as THREE from 'three'

/** Seconds the flash and the recoil last. */
export const FLASH_TIME = 0.12
/** Least seconds between two reactions, for damage dealt every frame. */
const INTERVAL = 0.1
const SQUASH = 0.09
const SWELL = 0.06
const TINT = new THREE.Color(0xff3a2a)

type Lit = THREE.Material & {
  emissive?: THREE.Color
}

/** Flashing copies of the materials, shared by every monster. */
export class FlashPaints {
  #copies = new Map<THREE.Material, THREE.Material>()

  of(material: Lit): THREE.Material {
    if (!material.emissive) return material

    let copy = this.#copies.get(material)

    if (!copy) {
      const flashing = material.clone() as THREE.MeshStandardMaterial
      flashing.emissive.copy(TINT)
      flashing.emissiveMap = null
      flashing.emissiveIntensity = 0.8
      copy = flashing
      this.#copies.set(material, copy)
    }

    return copy
  }

  dispose() {
    for (const copy of this.#copies.values()) copy.dispose()

    this.#copies.clear()
  }
}

export class HitReaction {
  readonly #paints: FlashPaints
  #painted: [THREE.Mesh, THREE.Material | THREE.Material[]][] = []
  #flash = 0
  #wait = 0
  #pending = 0

  constructor(paints: FlashPaints) {
    this.#paints = paints
  }

  /**
   * Counts `damage` and, at most every `INTERVAL`, flashes `body`.
   *
   * @returns The damage this reaction shows, `0` while it waits.
   */
  update(dt: number, body: THREE.Object3D, damage: number) {
    this.#pending += Math.max(0, damage)
    this.#wait -= dt

    if (this.#flash > 0) {
      this.#flash -= dt
      const k = Math.max(0, this.#flash / FLASH_TIME)
      body.scale.set(1 + SWELL * k, 1 - SQUASH * k, 1 + SWELL * k)
      if (this.#flash <= 0) this.restore()
    }

    if (this.#pending === 0 || this.#wait > 0) return 0

    const shown = this.#pending
    this.#pending = 0
    this.#wait = INTERVAL
    this.#flash = FLASH_TIME
    this.#tint(body)
    body.scale.set(1 + SWELL, 1 - SQUASH, 1 + SWELL)
    return shown
  }

  /** Gives the body back its own materials. */
  restore() {
    for (const [mesh, material] of this.#painted) mesh.material = material

    this.#painted.length = 0
  }

  #tint(body: THREE.Object3D) {
    this.restore()
    body.traverse((node) => {
      const mesh = node as THREE.Mesh

      if (!mesh.isMesh) return

      this.#painted.push([mesh, mesh.material])
      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map((material) => this.#paints.of(material))
        : this.#paints.of(mesh.material)
    })
  }
}
