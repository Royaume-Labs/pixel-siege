/*
 * Cuts voxel models apart. A model is made of quads of four vertices, each
 * bound to a single bone, so removing a limb is removing its quads.
 */
import * as THREE from 'three'

export interface Cut {
  /** Pieces that came off, in world space, centred on themselves. */
  pieces: THREE.Mesh[]
  /** Colours of the removed voxels, for the spray. */
  colours: THREE.Color[]
  centre: THREE.Vector3
}

const BLOOD = new THREE.Color(0x4a0806)
const CORNERS = 4
const INDICES = [0, 1, 2, 0, 2, 3]
/** Shrink of the dark core seen through the holes, in metres. */
const CORE_INSET = 0.09
const TORSO = ['hips', 'spine', 'chest', 'body', 'abdomen', 'seg_abdomen']

interface Quad {
  mesh: THREE.SkinnedMesh
  first: number
  bone: string
}

const vertex = new THREE.Vector3()

export class Dismemberable {
  #meshes: THREE.SkinnedMesh[] = []
  #owned: THREE.BufferGeometry[] = []
  #gone = new Set<string>()
  #cores: THREE.Mesh[] = []
  #root: THREE.Object3D
  #material: THREE.Material
  #box: THREE.BoxGeometry
  #blood: THREE.Material

  constructor(
    root: THREE.Object3D,
    material: THREE.Material,
    blood: THREE.Material,
    box: THREE.BoxGeometry,
  ) {
    this.#root = root
    this.#material = material
    this.#blood = blood
    this.#box = box
    root.traverse((node) => {
      const mesh = node as THREE.SkinnedMesh
      if (mesh.isSkinnedMesh) this.#meshes.push(mesh)
    })
  }

  /** Removes everything bound to `bones` and reddens the cut. */
  sever(bones: readonly string[]): Cut | null {
    const wanted = new Set(bones)
    const quads = this.#quads((quad) => wanted.has(quad.bone))
    if (quads.length === 0) return null
    const cut = this.#detach(quads, true)
    // The faces that touched the removed part are the stump.
    const seen = new Set(quads.map((quad) => this.#key(quad)))
    for (const quad of this.#quads(() => true)) {
      if (seen.has(this.#key(quad))) this.#paint(quad, BLOOD)
    }
    return cut
  }

  /**
   * Opens a hole in the torso around a point of the model at rest. `front` is
   * the side the shot came from.
   */
  pierce(x: number, y: number, front: boolean, radius: number): Cut | null {
    this.#addCores()
    const quads = this.#quads((quad) => {
      if (!TORSO.includes(quad.bone)) return false
      this.#centreOf(quad, vertex)
      return (
        Math.hypot(vertex.x - x, vertex.y - y) < radius &&
        (front ? vertex.z <= 0 : vertex.z > 0)
      )
    })
    return quads.length ? this.#detach(quads, false) : null
  }

  dispose() {
    for (const geometry of this.#owned) geometry.dispose()
    this.#owned.length = 0
    for (const core of this.#cores) core.removeFromParent()
  }

  #bone(mesh: THREE.SkinnedMesh, at: number) {
    const index = mesh.geometry.getAttribute('skinIndex').getX(at)
    return mesh.skeleton.bones[index].name
  }

  /** Quads still drawn that match `keep`. */
  #quads(keep: (quad: Quad) => boolean) {
    const found: Quad[] = []
    for (const mesh of this.#meshes) {
      const index = mesh.geometry.getIndex()!
      for (let i = 0; i < index.count; i += INDICES.length) {
        const first = index.getX(i)
        const quad = { mesh, first, bone: this.#bone(mesh, first) }
        if (keep(quad)) found.push(quad)
      }
    }
    return found
  }

  #centreOf({ mesh, first }: Quad, target: THREE.Vector3) {
    const position = mesh.geometry.getAttribute('position')
    target.set(0, 0, 0)
    for (let c = 0; c < CORNERS; c++) {
      target.x += position.getX(first + c) / CORNERS
      target.y += position.getY(first + c) / CORNERS
      target.z += position.getZ(first + c) / CORNERS
    }
    return target
  }

  #key(quad: Quad) {
    this.#centreOf(quad, vertex)
    const round = (value: number) => Math.round(value * 1000)
    return `${round(vertex.x)},${round(vertex.y)},${round(vertex.z)}`
  }

  /** The geometry is shared by every clone: copy it before the first change. */
  #own(mesh: THREE.SkinnedMesh) {
    if (this.#owned.includes(mesh.geometry)) return
    mesh.geometry = mesh.geometry.clone()
    this.#owned.push(mesh.geometry)
  }

  #paint({ mesh, first }: Quad, colour: THREE.Color) {
    if (!mesh.geometry.hasAttribute('color')) return
    this.#own(mesh)
    const attribute = mesh.geometry.getAttribute('color')
    for (let c = 0; c < CORNERS; c++) {
      attribute.setXYZ(first + c, colour.r, colour.g, colour.b)
    }
    attribute.needsUpdate = true
  }

  /** Takes quads off the model; with `keep`, returns them as a loose piece. */
  #detach(quads: Quad[], keep: boolean): Cut {
    this.#root.updateWorldMatrix(true, true)
    const positions: number[] = []
    const colours: number[] = []
    const indices: number[] = []
    const palette: THREE.Color[] = []
    const centre = new THREE.Vector3()
    const byMesh = new Map<THREE.SkinnedMesh, Set<number>>()
    for (const { mesh, first } of quads) {
      mesh.skeleton.update()
      const colour = mesh.geometry.getAttribute('color')
      const tint = colour
        ? new THREE.Color().fromBufferAttribute(colour, first)
        : (mesh.material as THREE.MeshStandardMaterial).emissive.clone()
      palette.push(tint)
      const base = positions.length / 3
      for (let c = 0; c < CORNERS; c++) {
        vertex.fromBufferAttribute(
          mesh.geometry.getAttribute('position'),
          first + c,
        )
        mesh.applyBoneTransform(first + c, vertex)
        vertex.applyMatrix4(mesh.matrixWorld)
        positions.push(vertex.x, vertex.y, vertex.z)
        colours.push(tint.r, tint.g, tint.b)
        centre.add(vertex)
      }
      for (const i of INDICES) indices.push(base + i)
      let removed = byMesh.get(mesh)
      if (!removed) byMesh.set(mesh, (removed = new Set()))
      removed.add(first)
      this.#gone.add(`${mesh.id}:${first}`)
    }
    centre.divideScalar(positions.length / 3)
    for (const [mesh, removed] of byMesh) {
      this.#own(mesh)
      const index = mesh.geometry.getIndex()!
      const left: number[] = []
      for (let i = 0; i < index.count; i++) {
        const at = index.getX(i)
        if (!removed.has(at - (at % CORNERS))) left.push(at)
      }
      mesh.geometry.setIndex(left)
    }

    const pieces: THREE.Mesh[] = []
    if (keep) {
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(positions, 3),
      )
      geometry.setAttribute(
        'color',
        new THREE.Float32BufferAttribute(colours, 3),
      )
      geometry.setIndex(indices)
      geometry.translate(-centre.x, -centre.y, -centre.z)
      geometry.computeVertexNormals()
      const piece = new THREE.Mesh(geometry, this.#material)
      piece.position.copy(centre)
      pieces.push(piece)
    }
    return { pieces, colours: palette, centre }
  }

  /** A dark block inside each part of the torso, for the holes to show. */
  #addCores() {
    if (this.#cores.length) return
    const bounds = new Map<string, { box: THREE.Box3; quad: Quad }>()
    for (const quad of this.#quads((q) => TORSO.includes(q.bone))) {
      let entry = bounds.get(quad.bone)
      if (!entry) {
        bounds.set(quad.bone, (entry = { box: new THREE.Box3(), quad }))
      }
      entry.box.expandByPoint(this.#centreOf(quad, vertex))
    }
    for (const [name, { box, quad }] of bounds) {
      const { skeleton } = quad.mesh
      const at = skeleton.bones.findIndex((bone) => bone.name === name)
      const core = new THREE.Mesh(this.#box, this.#blood)
      box.getSize(core.scale).subScalar(CORE_INSET * 2)
      core.scale.max(new THREE.Vector3().setScalar(CORE_INSET))
      box.getCenter(core.position).applyMatrix4(skeleton.boneInverses[at])
      skeleton.bones[at].add(core)
      this.#cores.push(core)
    }
  }
}
