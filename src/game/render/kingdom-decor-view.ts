/*
 * Draws the decor models of the kingdom: the props of a chunk are baked into
 * one mesh per draw distance, all of them on one texture atlas.
 */
import * as THREE from 'three'
import { DECOR } from '../data/kingdom-decor.ts'
import type { Prop } from '../world/royaume/builder.ts'

const ROOT = '/assets/models/kingdom-decor'
/** Side of a chunk of props, in metres. */
const CHUNK = 80
/** Stored positions are in half millimetres. */
const FIXED = 2000
/** Draw distance by the largest side of a prop: under it, seen this far. */
const RANGES: readonly (readonly [size: number, range: number])[] = [
  [1.2, 90],
  [3, 160],
  [Infinity, 420],
]

/** Offset in models.bin, vertex count and index count. */
type Slice = [offset: number, vertices: number, indices: number]
type Index = Record<string, { solid?: Slice; glow?: Slice }>

interface Model {
  p: Float32Array
  n: Float32Array
  u: Float32Array
  i: Uint16Array
}

function decode(bin: ArrayBuffer, [offset, vertices, indices]: Slice): Model {
  const aligned = (bytes: number) => Math.ceil(bytes / 4) * 4
  let at = offset
  const p = new Int16Array(bin, at, vertices * 3)
  at += aligned(vertices * 6)
  const n = new Int8Array(bin, at, vertices * 3)
  at += aligned(vertices * 3)
  const u = new Uint16Array(bin, at, vertices * 2)
  at += aligned(vertices * 4)
  return {
    p: Float32Array.from(p, (v) => v / FIXED),
    n: Float32Array.from(n, (v) => v / 127),
    u: Float32Array.from(u, (v) => v / 65535),
    i: new Uint16Array(bin, at, indices),
  }
}

/** Copies the model at every place where it stands into one geometry. */
function bake(list: readonly { prop: Prop; model: Model }[]) {
  let vertices = 0
  let indices = 0
  for (const { model } of list) {
    vertices += model.p.length / 3
    indices += model.i.length
  }
  const position = new Float32Array(vertices * 3)
  const normal = new Float32Array(vertices * 3)
  const uv = new Float32Array(vertices * 2)
  const index = new Uint32Array(indices)
  let v = 0
  let i = 0
  for (const { prop, model } of list) {
    const angle = (prop.turn * Math.PI) / 2
    const cos = Math.round(Math.cos(angle))
    const sin = Math.round(Math.sin(angle))
    for (let k = 0; k < model.p.length; k += 3) {
      const x = model.p[k]! * prop.scale
      const z = model.p[k + 2]! * prop.scale
      const at = v * 3 + k
      position[at] = prop.x + x * cos + z * sin
      position[at + 1] = prop.y + model.p[k + 1]! * prop.scale
      position[at + 2] = prop.z - x * sin + z * cos
      normal[at] = model.n[k]! * cos + model.n[k + 2]! * sin
      normal[at + 1] = model.n[k + 1]!
      normal[at + 2] = -model.n[k]! * sin + model.n[k + 2]! * cos
    }
    uv.set(model.u, v * 2)
    for (const value of model.i) index[i++] = value + v
    v += model.p.length / 3
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geometry.setIndex(new THREE.BufferAttribute(index, 1))
  geometry.computeBoundingSphere()
  return geometry
}

export class KingdomDecorView {
  readonly group = new THREE.Group()
  readonly ready: Promise<void>
  readonly #chunks: {
    mesh: THREE.Mesh
    x: number
    z: number
    range: number
  }[] = []
  #materials: THREE.Material[] = []
  #texture: THREE.Texture | null = null
  #position: THREE.Vector3 | null = null
  #disposed = false

  constructor(props: readonly Prop[]) {
    this.ready =
      typeof document === 'undefined'
        ? Promise.resolve()
        : this.#load(props).catch((error: unknown) =>
            console.error('Cannot load the decor of the kingdom', error),
          )
  }

  update(position: THREE.Vector3) {
    this.#position = position
    for (const { mesh, x, z, range } of this.#chunks) {
      mesh.visible = Math.hypot(position.x - x, position.z - z) < range
    }
  }

  dispose() {
    this.#disposed = true
    this.group.removeFromParent()
    for (const { mesh } of this.#chunks) mesh.geometry.dispose()
    for (const material of this.#materials) material.dispose()
    this.#texture?.dispose()
  }

  async #load(props: readonly Prop[]) {
    const get = async (file: string) => {
      const response = await fetch(`${ROOT}/${file}`)
      if (!response.ok) throw new Error(`${file}: ${response.status}`)
      return response
    }
    const [index, bin, texture] = await Promise.all([
      get('index.json').then((r) => r.json() as Promise<Index>),
      get('models.bin').then((r) => r.arrayBuffer()),
      new THREE.TextureLoader().loadAsync(`${ROOT}/atlas.png`),
    ])
    if (this.#disposed) return texture.dispose()
    texture.flipY = false
    texture.colorSpace = THREE.SRGBColorSpace
    texture.magFilter = THREE.NearestFilter
    texture.minFilter = THREE.NearestMipmapLinearFilter
    this.#texture = texture
    const materials = {
      solid: new THREE.MeshLambertMaterial({ map: texture, alphaTest: 0.05 }),
      glow: new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.05 }),
    }
    this.#materials = Object.values(materials)

    const models = new Map<string, Model>()
    const chunks = new Map<string, { prop: Prop; model: Model }[]>()
    for (const prop of props) {
      const [x0, x1, height, z0, z1] = DECOR[prop.name]
      const size = Math.max(x1 - x0, height, z1 - z0) * prop.scale
      const range = RANGES.findIndex(([under]) => size < under)
      for (const kind of ['solid', 'glow'] as const) {
        const slice = index[prop.name]?.[kind]
        if (!slice) continue
        const name = `${prop.name}|${kind}`
        let model = models.get(name)
        if (!model) models.set(name, (model = decode(bin, slice)))
        const id = `${kind}|${range}|${Math.floor(prop.x / CHUNK)}|${Math.floor(prop.z / CHUNK)}`
        const list = chunks.get(id)
        if (list) list.push({ prop, model })
        else chunks.set(id, [{ prop, model }])
      }
    }
    for (const [id, list] of chunks) {
      const [kind, range, i, j] = id.split('|') as [
        'solid' | 'glow',
        string,
        string,
        string,
      ]
      const mesh = new THREE.Mesh(bake(list), materials[kind])
      mesh.receiveShadow = true
      // Small things cast no shadow worth its draw call.
      mesh.castShadow = kind === 'solid' && range !== '0'
      this.group.add(mesh)
      this.#chunks.push({
        mesh,
        x: (Number(i) + 0.5) * CHUNK,
        z: (Number(j) + 0.5) * CHUNK,
        range: RANGES[Number(range)]![1],
      })
    }
    if (this.#position) this.update(this.#position)
  }
}
