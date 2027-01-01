/*
 * What never moves, gathered: every placed model is melted into one mesh per
 * square of the map, material and size. A mesh is drawn only while the eye is
 * near enough for what it holds, so furniture costs nothing from the street.
 * Its geometry is kept only while the eye is near enough to come back for it:
 * past that it is released, and melted again from its pieces when the eye
 * comes near. Nothing here depends on what another machine draws.
 */
import * as THREE from "three"

/** Side of a square. What shows from afar goes by larger ones: a draw call costs more than the triangles it spares. */
export const CELL = { room: 96, small: 96, large: 200 } as const
/** Furthest an eye still sees the furniture, then the small things, then all the rest, in metres. */
export const RANGE = { room: 85, small: 210, large: Infinity } as const
export type Size = keyof typeof RANGE

/** What shows only near is kept this many squares of its size beyond that, then released one further. */
const HELD = 2
/** Meshes melted at most per image once the first is over: walking on brings them faster than they are needed. */
const PER_IMAGE = 16
/** Images over which every mesh built is drawn: the shadows are baked with everything there. */
const BAKING = 2

interface Piece {
  geometry: THREE.BufferGeometry
  matrix: THREE.Matrix4
}

interface Chunk {
  readonly size: Size
  readonly material: THREE.Material
  readonly pieces: readonly Piece[]
  /** Built at once and never released: the castle, which is the horizon. */
  readonly pinned: boolean
  /** What encloses the pieces, in the world; the mesh's own sphere once melted. */
  readonly at: THREE.Vector3
  radius: number
  /** Metres from the eye to the centre: drawn nearer than `show`, melted nearer than `keep`, released past `release`. */
  show: number
  keep: number
  release: number
  mesh: THREE.Mesh | null
  shown: boolean
}

interface Batch {
  size: Size
  material: THREE.Material
  x: number
  z: number
  pinned: boolean
  pieces: Piece[]
}

const NOTHING = new THREE.Sphere()

/** The sphere of a geometry, computed once; an empty one for a geometry without points. */
const sphereOf = (geometry: THREE.BufferGeometry) => {
  geometry.computeBoundingSphere()

  return geometry.boundingSphere ?? NOTHING
}

/** The greatest of the scales a matrix applies: the length of its longest axis. */
const scaleOf = (m: THREE.Matrix4) => {
  const e = m.elements

  return Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]))
}

/** The sphere that encloses the pieces once placed: the middle of theirs, as far as the farthest of theirs. */
const around = (pieces: readonly Piece[]) => {
  const at = new THREE.Vector3()
  const spheres = pieces.map(({ geometry, matrix }) => {
    const s = sphereOf(geometry)
    const centre = s.center.clone().applyMatrix4(matrix)
    at.add(centre)
    return {
      centre,
      radius: s.radius * scaleOf(matrix),
    }
  })
  at.multiplyScalar(1 / pieces.length)
  let radius = 0
  for (const { centre, radius: r } of spheres) radius = Math.max(radius, at.distanceTo(centre) + r)

  return { at, radius }
}

export class StaticScene {
  readonly #batches = new Map<string, Batch>()

  /** `pinned`: what is the horizon, built at once and never released. */
  add(size: Size, material: THREE.Material, geometry: THREE.BufferGeometry, matrix: THREE.Matrix4, pinned = false) {
    const [x, z] = [
      Math.floor(matrix.elements[12] / CELL[size]),
      Math.floor(matrix.elements[14] / CELL[size]),
    ]
    const key = `${size}/${material.uuid}/${x}/${z}`
    let batch = this.#batches.get(key)
    if (!batch) this.#batches.set(
      key,
      (batch = {
        size,
        material,
        x,
        z,
        pinned,
        pieces: [],
      }),
    )
    batch.pinned ||= pinned
    batch.pieces.push({ geometry, matrix })
  }

  /**
   * Keeps the pieces and returns what melts them as the eye moves. `casters`:
   * what casts a shadow is melted at once, for the one bake of the map.
   * `reach`: how far the eye keeps what shows from afar.
   */
  stream(
    root: THREE.Group,
    {
      casters,
      reach,
    }: {
      casters: boolean
      reach: number
    },
  ) {
    const chunks: Chunk[] = []
    for (const { size, material, pieces, pinned } of this.#batches.values()) {
      const { at, radius } = around(pieces)
      chunks.push({ size, material, pieces, pinned, at, radius, show: 0, keep: 0, release: 0, mesh: null, shown: false })
    }
    this.#batches.clear()

    return new StaticStream(root, chunks, casters, reach)
  }
}

/** Melts what the eye is near enough for and releases the rest. */
export class StaticStream {
  readonly #root: THREE.Group
  readonly #chunks: readonly Chunk[]
  readonly #materials: ReadonlySet<THREE.Material>
  #reach: number
  #images = 0
  #built = 0
  #shown = 0

  constructor(root: THREE.Group, chunks: readonly Chunk[], casters: boolean, reach: number) {
    this.#root = root
    this.#chunks = chunks
    this.#materials = new Set(chunks.map(({ material }) => material))
    this.#reach = reach
    for (const chunk of chunks) this.#ranges(chunk, reach)
    // What casts a shadow stands from the first image, wherever the eye is: the bake takes them all.
    if (casters) for (const chunk of chunks) if (chunk.pinned || chunk.size !== "room") this.#melt(chunk, false)
  }

  /** Every material its meshes are drawn with, those released included: their owner disposes of them. */
  get materials() {
    return this.#materials
  }

  /** Meshes whose geometry stands, and meshes drawn at the last image. */
  get count() {
    return { built: this.#built, shown: this.#shown }
  }

  /** How far the eye keeps what shows from afar; the fog hides where it stops. */
  setReach(reach: number) {
    this.#reach = reach
    for (const chunk of this.#chunks) this.#ranges(chunk, reach)
  }

  update(eye: THREE.Vector3) {
    this.#images++
    const first = this.#images === 1
    const baking = this.#images <= BAKING
    let melted = 0
    this.#shown = 0

    for (const chunk of this.#chunks) {
      const d = Math.hypot(eye.x - chunk.at.x, eye.z - chunk.at.z)
      const { mesh } = chunk
      if (mesh) {
        if (!baking && !chunk.pinned && d > chunk.release) {
          this.#release(chunk)
          continue
        }
        const shown = baking || this.#seen(chunk, d, eye.y)
        if (shown !== chunk.shown) {
          chunk.shown = shown
          mesh.visible = shown
        }
        if (shown) this.#shown++
      } else if (d < chunk.keep && (first || melted < PER_IMAGE)) {
        melted++
        this.#melt(chunk, baking || this.#seen(chunk, d, eye.y))
        if (chunk.shown) this.#shown++
      }
    }
  }

  /** Releases every mesh; the pieces stay, as long as their owner keeps them. */
  dispose() {
    for (const chunk of this.#chunks) if (chunk.mesh) this.#release(chunk)
  }

  /** Whether a mesh nearer than `d` to an eye at `y` is on the eye's level: a room seen from the air holds nothing to show. */
  #seen(chunk: Chunk, d: number, y: number) {
    return d < chunk.show && (chunk.size === "large" || Math.abs(y - chunk.at.y) < RANGE[chunk.size])
  }

  /** The distances of a mesh, from its size and from how far the eye keeps what shows from afar. */
  #ranges(chunk: Chunk, reach: number) {
    const side = CELL[chunk.size]
    const range = RANGE[chunk.size]
    // What shows from near keeps its distances; what shows from afar is kept as far as the eye draws, the horizon for ever.
    chunk.show = Number.isFinite(range) ? range + Math.min(chunk.radius, side) : chunk.pinned ? Infinity : reach
    chunk.keep = Number.isFinite(range) ? range + side * HELD : chunk.pinned ? Infinity : reach
    chunk.release = chunk.keep + side
  }

  #melt(chunk: Chunk, shown: boolean) {
    const geometry = melt(chunk.pieces)
    const sphere = sphereOf(geometry)
    chunk.at.copy(sphere.center)
    chunk.radius = sphere.radius
    this.#ranges(chunk, this.#reach)
    const bright = chunk.material instanceof THREE.MeshBasicMaterial
    const mesh = new THREE.Mesh(geometry, chunk.material)
    // The sun does not reach the rooms.
    mesh.castShadow = !bright && chunk.size !== "room"
    mesh.receiveShadow = !bright
    mesh.updateMatrix()
    mesh.matrixAutoUpdate = false
    chunk.mesh = mesh
    chunk.shown = shown
    mesh.visible = shown
    this.#root.add(mesh)
    this.#built++
  }

  #release(chunk: Chunk) {
    const mesh = chunk.mesh
    if (!mesh) return
    mesh.geometry.dispose()
    this.#root.remove(mesh)
    chunk.mesh = null
    chunk.shown = false
    this.#built--
  }
}

/** Copies the pieces, moved in place, into one geometry. The shading is flat: no normals but for the shadows. */
const melt = (pieces: readonly Piece[]) => {
  let vertices = 0
  let indices = 0
  for (const { geometry: g } of pieces) {
    vertices += g.attributes.position.count
    indices += g.index ? g.index.count : g.attributes.position.count
  }
  const position = new Float32Array(vertices * 3)
  const normal = new Int8Array(vertices * 3)
  const uv = new Float32Array(vertices * 2)
  const color = new Uint8Array(vertices * 3).fill(255)
  const index = new Uint32Array(indices)
  const [p, n, rotation] = [
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Matrix3(),
  ]
  let v = 0
  let i = 0
  for (const { geometry: g, matrix } of pieces) {
    const a = g.attributes
    rotation.getNormalMatrix(matrix)
    for (let k = 0; k < a.position.count; k++) {
      p.fromBufferAttribute(a.position, k)
        .applyMatrix4(matrix)
        .toArray(position, (v + k) * 3)
      n.fromBufferAttribute(a.normal, k)
        .applyMatrix3(rotation)
        .normalize()
        .multiplyScalar(127)
        .toArray(normal, (v + k) * 3)
      uv[(v + k) * 2] = a.uv.getX(k)
      uv[(v + k) * 2 + 1] = a.uv.getY(k)
      if (a.color) for (const [c, get] of (["getX", "getY", "getZ"] as const).entries()) color[(v + k) * 3 + c] = Math.min(255, a.color[get](k) * 255)
    }
    const count = g.index ? g.index.count : a.position.count
    for (let k = 0; k < count; k++) index[i + k] = v + (g.index ? g.index.getX(k) : k)
    v += a.position.count
    i += count
  }
  const out = new THREE.BufferGeometry()
  out.setAttribute("position", new THREE.BufferAttribute(position, 3))
  out.setAttribute("normal", new THREE.BufferAttribute(normal, 3, true))
  out.setAttribute("uv", new THREE.BufferAttribute(uv, 2))
  out.setAttribute("color", new THREE.BufferAttribute(color, 3, true))
  out.setIndex(new THREE.BufferAttribute(index, 1))
  out.computeBoundingSphere()

  return out
}
