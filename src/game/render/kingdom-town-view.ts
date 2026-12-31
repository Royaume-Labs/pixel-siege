/*
 * Draws the buildings and props of the kingdom. All the models of an atlas page
 * share one batched mesh; what stands far is hidden, and a far house is drawn
 * as its bare shape, in the colours of its walls and roof.
 */
import * as THREE from "three"
import { MODELS, type ModelName } from "@/game/data/kingdom-map"
import type { Prop } from "@/game/world/royaume/plan"

const ROOT = "/assets/models/kingdom-town"
/** Stored positions are in steps of 2 mm. */
const FIXED = 500
/** Side of a cell of placements, shown or hidden together. */
const CELL = 48
/** How far the viewer moves before the cells are sorted again. */
const STEP = 8
/** Full models are seen this far, by their largest side. */
const RANGES: readonly (readonly [size: number, range: number])[] = [
  [1.2, 60],
  [3, 100],
  [6, 160],
  // Houses, past which their bare shape takes over.
  [22, 180],
  [Infinity, 800],
]
/** A back house is simplified sooner. */
const BACK_RANGE = 70
/** Past this, the mist leaves nothing of the bare shapes. */
const FAR = 520
/** From the air, during the arrival, the whole town shows. */
const AIRBORNE = 60
const AIR_FAR = 2200

/** Offset in models.pack, vertex count and index count. */
type Slice = [offset: number, vertices: number, indices: number]
interface Entry {
  solid?: Slice
  glow?: Slice
  page: number
  roof: number
  wall: number
}
interface Index {
  pages: number
  models: Record<string, Entry>
}

/** The town as the import tool left it in `public/`. */
export interface TownAssets {
  index: Index
  bin: ArrayBuffer
  textures: THREE.Texture[]
}

const decode = (bin: ArrayBuffer, [offset, vertices, indices]: Slice) => {
  const aligned = (bytes: number) => Math.ceil(bytes / 4) * 4
  let at = offset
  const p = new Int16Array(bin, at, vertices * 3)
  at += aligned(vertices * 6)
  const n = new Int8Array(bin, at, vertices * 3)
  at += aligned(vertices * 3)
  const u = new Uint16Array(bin, at, vertices * 2)
  at += aligned(vertices * 4)
  const i = vertices > 65536 ? new Uint32Array(bin, at, indices) : new Uint16Array(bin, at, indices)
  const geometry = new THREE.BufferGeometry()
  const attribute = (from: ArrayLike<number>, size: number, unit: number) =>
    new THREE.BufferAttribute(
      Float32Array.from(from, (v) => v / unit),
      size,
    )
  geometry.setAttribute("position", attribute(p, 3, FIXED))
  geometry.setAttribute("normal", attribute(n, 3, 127))
  geometry.setAttribute("uv", attribute(u, 2, 65535))
  geometry.setIndex(new THREE.BufferAttribute(Uint32Array.from(i), 1))
  return geometry
}

/** Walls up to the eaves and a ridged roof: twenty triangles or so. */
const bareShape = (name: ModelName, { roof, wall }: Entry) => {
  const [x0, x1, h, z0, z1] = MODELS[name]
  const eaves = h * 0.62
  const mid = (z0 + z1) / 2
  const position: number[] = []
  const color: number[] = []
  const face = (tint: number, ...points: number[][]) => {
    const c = new THREE.Color(tint)

    for (let k = 2; k < points.length; k++) {
      for (const point of [points[0]!, points[k - 1]!, points[k]!]) {
        position.push(...point)
        color.push(c.r, c.g, c.b)
      }
    }
  }
  const a = [x0, 0, z1]
  const b = [x1, 0, z1]
  const c = [x1, 0, z0]
  const d = [x0, 0, z0]
  const up = (p: number[]) => [p[0]!, eaves, p[2]!]
  const west = [x0, h * 0.92, mid]
  const east = [x1, h * 0.92, mid]
  face(wall, a, b, up(b), up(a))
  face(wall, c, d, up(d), up(c))
  face(wall, b, c, up(c), east, up(b))
  face(wall, d, a, up(a), west, up(d))
  face(roof, up(a), up(b), east, west)
  face(roof, up(c), up(d), west, east)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(color, 3))
  geometry.computeVertexNormals()
  return geometry
}

/** One drawing of one placement, visible between two distances in metres at a draw distance of 1. */
interface Instance {
  mesh: THREE.BatchedMesh
  id: number
  near: number
  far: number
}

interface Cell {
  x: number
  z: number
  instances: Instance[]
}

/** Which geometry of which batch draws a model. */
interface Shape {
  geometry: THREE.BufferGeometry
  batch: string
}

/** Models carrying the colours of whoever holds the kingdom. */
const COLOURS = /flag|banner|heraldic|castle_(keep|gate)/

/** Turns the red cloth of a material blue as the kingdom is freed. */
const flying = (material: THREE.Material, liberated: { value: number }) => {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.liberated = liberated
    shader.fragmentShader = `uniform float liberated;\n${shader.fragmentShader}`.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
        if (diffuseColor.r > diffuseColor.g * 2.0 && diffuseColor.r > diffuseColor.b * 1.6) {
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.bgr, liberated);
        }`,
    )
  }
  material.customProgramCacheKey = () => "kingdom-colours"
}

const fetchAssets = async (): Promise<TownAssets> => {
  const get = async (file: string) => {
    const response = await fetch(`${ROOT}/${file}`)

    if (!response.ok) throw new Error(`${file}: ${response.status}`)

    return response
  }
  const [index, bin] = await Promise.all([
    get("index.json").then((r) => r.json() as Promise<Index>),
    get("models.pack").then((r) => new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()),
  ])

  const textures = await Promise.all(Array.from({ length: index.pages }, (_, n) => new THREE.TextureLoader().loadAsync(`${ROOT}/atlas-${n}.png`)))
  return { index, bin, textures }
}

export class KingdomTownView {
  readonly group = new THREE.Group()
  readonly #liberated = { value: 0 }
  readonly ready: Promise<void>
  readonly #cells = new Map<string, Cell>()
  readonly #meshes: THREE.BatchedMesh[] = []
  readonly #materials: THREE.Material[] = []
  readonly #textures: THREE.Texture[] = []
  readonly #seen = new THREE.Vector2(Infinity, Infinity)
  #position: THREE.Vector3 | null = null
  #airborne = false
  #disposed = false
  #scale = 1

  constructor(props: readonly Prop[], load?: () => Promise<TownAssets>) {
    // Headless, nothing is fetched.
    const source = load ?? (typeof document === "undefined" ? null : fetchAssets)
    this.ready = source
      ? this.#load(props, source).catch((error: unknown) => console.error("Cannot load the town of the kingdom", error))
      : Promise.resolve()
  }

  liberate(share: number) {
    this.#liberated.value = share
  }

  /** How far the town is drawn, 1 for all of it: sorted again where the viewer stands. */
  setDrawDistance(scale: number) {
    if (scale === this.#scale) return

    this.#scale = scale
    this.#sortAgain()
  }

  update(position: THREE.Vector3) {
    this.#position = position
    const airborne = position.y > AIRBORNE
    const dx = position.x - this.#seen.x
    const dz = position.z - this.#seen.y

    if (airborne === this.#airborne && dx * dx + dz * dz < STEP * STEP) {
      return
    }

    this.#seen.set(position.x, position.z)
    this.#airborne = airborne

    const scale = this.#scale

    for (const { x, z, instances } of this.#cells.values()) {
      const distance = Math.hypot(position.x - x, position.z - z)

      for (const { mesh, id, near, far } of instances) {
        // From the air the bare shapes reach as far as the camera flies, whatever the draw distance.
        const reach = airborne && far === FAR ? AIR_FAR : far * scale
        mesh.setVisibleAt(id, distance >= near * scale && distance < reach)
      }
    }
  }

  /** Sorts the drawings again where the viewer stands, moved or not. */
  #sortAgain() {
    this.#seen.set(Infinity, Infinity)
    if (this.#position) this.update(this.#position)
  }

  dispose() {
    this.#disposed = true
    this.group.removeFromParent()

    for (const mesh of this.#meshes) mesh.dispose()

    for (const material of this.#materials) material.dispose()

    for (const texture of this.#textures) texture.dispose()
  }

  async #load(props: readonly Prop[], load: () => Promise<TownAssets>) {
    const { index, bin, textures } = await load()
    this.#textures.push(...textures)

    if (this.#disposed) return this.dispose()

    for (const texture of textures) {
      texture.flipY = false
      texture.colorSpace = THREE.SRGBColorSpace
      texture.magFilter = THREE.NearestFilter
      texture.minFilter = THREE.NearestMipmapLinearFilter
    }

    const shapes = new Map<string, Shape[]>()
    const shapesOf = (name: ModelName) => {
      let list = shapes.get(name)

      if (!list) {
        const entry = index.models[name]!
        list = (["solid", "glow"] as const).flatMap((kind) => {
          const slice = entry[kind]
          return slice ? [{ geometry: decode(bin, slice), batch: `${kind}:${entry.page}` }] : []
        })
        shapes.set(name, list)
      }

      return list
    }
    const bare = new Map<string, Shape>()
    const bareOf = (name: ModelName) => {
      let shape = bare.get(name)

      if (!shape) {
        shape = { geometry: bareShape(name, index.models[name]!), batch: "bare" }
        bare.set(name, shape)
      }

      return shape
    }

    /* What goes in each batch, before any batch is sized. */
    const batches = new Map<
      string,
      {
        shape: Shape
        prop: Prop
        near: number
        far: number
      }[]
    >()
    const add = (shape: Shape, prop: Prop, near: number, far: number) => {
      const list = batches.get(shape.batch)
      const item = { shape, prop, near, far }
      if (list) list.push(item)
      else batches.set(shape.batch, [item])
    }

    for (const prop of props) {
      const [x0, x1, height, z0, z1] = MODELS[prop.name]
      const size = Math.max(x1 - x0, height, z1 - z0) * prop.scale
      const house = prop.name.includes("_house") || /_v\d\d$/.test(prop.name)
      const range = house ? (prop.back ? BACK_RANGE : RANGES[3]![1]) : RANGES.find(([under]) => size < under)![1]

      for (const shape of shapesOf(prop.name)) {
        // A batch of their own, for the shader that changes their colours.
        const flag = COLOURS.test(prop.name)
        add(flag ? { ...shape, batch: `${shape.batch}:colours` } : shape, prop, 0, range)
      }

      if (house) add(bareOf(prop.name), prop, range, FAR)
    }

    const matrix = new THREE.Matrix4()
    const turn = new THREE.Quaternion()
    const up = new THREE.Vector3(0, 1, 0)
    const at = new THREE.Vector3()
    const scale = new THREE.Vector3()

    for (const [name, items] of batches) {
      const geometries = new Set(items.map((item) => item.shape.geometry))
      let vertices = 0
      let indices = 0

      for (const geometry of geometries) {
        vertices += geometry.getAttribute("position").count
        indices += geometry.index?.count ?? 0
      }

      const [kind, page, colours] = name.split(":")
      const map = textures[Number(page)]
      const material =
        kind === "bare"
          ? new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
          : kind === "glow"
            ? new THREE.MeshBasicMaterial({ map: map!, alphaTest: 0.05 })
            : new THREE.MeshLambertMaterial({ map: map!, alphaTest: 0.05 })
      if (colours) flying(material, this.#liberated)
      this.#materials.push(material)
      const mesh = new THREE.BatchedMesh(items.length, vertices, indices, material)
      mesh.sortObjects = false
      mesh.receiveShadow = true
      mesh.castShadow = kind === "solid"
      // The instances are culled one by one.
      mesh.frustumCulled = false
      const ids = new Map<THREE.BufferGeometry, number>()

      for (const geometry of geometries) {
        ids.set(geometry, mesh.addGeometry(geometry))
        geometry.dispose()
      }

      for (const { shape, prop, near, far } of items) {
        const id = mesh.addInstance(ids.get(shape.geometry)!)
        matrix.compose(at.set(prop.x, prop.y, prop.z), turn.setFromAxisAngle(up, (prop.turn * Math.PI) / 2), scale.setScalar(prop.scale))
        mesh.setMatrixAt(id, matrix)
        mesh.setVisibleAt(id, false)
        const i = Math.floor(prop.x / CELL)
        const j = Math.floor(prop.z / CELL)
        const key = `${i}|${j}`
        let cell = this.#cells.get(key)

        if (!cell) {
          cell = {
            x: (i + 0.5) * CELL,
            z: (j + 0.5) * CELL,
            instances: [],
          }
          this.#cells.set(key, cell)
        }

        cell.instances.push({ mesh, id, near, far })
      }

      this.#meshes.push(mesh)
      this.group.add(mesh)
    }

    this.#sortAgain()
  }
}
