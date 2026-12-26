/*
 * Turns the wardrobe of the owner into the models of the game: the bare
 * soldier with its clips, one file of pieces per collection, and the catalogue.
 *
 *   node tools/character/import-wardrobe.ts <unzipped wardrobe folder>
 *
 * The exports draw one mesh per cube. They are merged here into one mesh per
 * bone and per piece, so that a soldier costs a few draw calls.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { decodePng, encodePng } from './png.ts'

/** File of each collection of the delivery: file names are in English. */
const FILES: Readonly<Record<string, string>> = {
  royaume: 'kingdom',
  gendarmerie: 'gendarmerie',
  bots: 'bots',
  chevaliers: 'knights',
  romains: 'romans',
  samourais: 'samurai',
  pirates: 'pirates',
  alchimistes: 'alchemists',
  mecaniciens: 'mechanics',
  explorateurs: 'explorers',
  survivants: 'survivors',
  cultes: 'cults',
  gardiens: 'guardians',
  elementaires: 'elementals',
  esprits: 'spirits',
  steampunk: 'steampunk',
  cyberpunk: 'cyberpunk',
  biomecaniques: 'biomechanics',
  saisonniers: 'seasonal',
  rainette: 'rainette',
}

const MODELS = 'public/assets/models/character'
const PIECES = 'public/assets/models/wardrobe'
const CATALOGUE = 'src/game/data/wardrobe-catalogue.json'
/** The default patch, and the name it takes once blue. */
const CROWN_PATCH = 'ecusson_01'

interface Node {
  name: string
  mesh?: number
  children?: number[]
  translation?: number[]
  rotation?: number[]
  scale?: number[]
}

interface Gltf {
  nodes: Node[]
  scenes: { nodes: number[] }[]
  meshes: {
    primitives: { attributes: Record<string, number>; indices: number }[]
  }[]
  accessors: {
    bufferView: number
    byteOffset?: number
    componentType: number
    count: number
    type: string
  }[]
  bufferViews: { byteOffset?: number }[]
  buffers: { uri: string }[]
  images: { uri: string }[]
  samplers: object[]
  animations: {
    name: string
    samplers: { input: number; output: number; interpolation?: string }[]
    channels: { sampler: number; target: { node: number; path: string } }[]
  }[]
}

const decode = (uri: string) => Buffer.from(uri.split(',')[1]!, 'base64')
const FLOAT = 5126
const UNSIGNED_SHORT = 5123
const WIDTHS: Readonly<Record<string, number>> = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
}
/** Materials of the pieces: the cube names say which one. */
const KINDS = ['solid', 'glow', 'ghost'] as const

function kindOf(name: string) {
  if (name.includes('glow')) return 1
  return name.includes('ghost') ? 2 : 0
}

function read(gltf: Gltf, data: Buffer, index: number): number[] {
  const accessor = gltf.accessors[index]!
  const start =
    (gltf.bufferViews[accessor.bufferView]!.byteOffset ?? 0) +
    (accessor.byteOffset ?? 0)
  const length = accessor.count * WIDTHS[accessor.type]!
  return Array.from({ length }, (_, at) =>
    accessor.componentType === FLOAT
      ? data.readFloatLE(start + at * 4)
      : accessor.componentType === UNSIGNED_SHORT
        ? data.readUInt16LE(start + at * 2)
        : data.readUInt32LE(start + at * 4),
  )
}

/** `v` turned by the quaternion `q`. */
function rotate([x, y, z]: number[], [qx, qy, qz, qw]: number[]) {
  const tx = 2 * (qy! * z! - qz! * y!)
  const ty = 2 * (qz! * x! - qx! * z!)
  const tz = 2 * (qx! * y! - qy! * x!)
  return [
    x! + qw! * tx + qy! * tz - qz! * ty,
    y! + qw! * ty + qz! * tx - qx! * tz,
    z! + qw! * tz + qx! * ty - qy! * tx,
  ]
}

interface Shape {
  position: number[]
  normal: number[]
  uv: number[]
  index: number[]
}

const emptyShape = (): Shape => ({
  position: [],
  normal: [],
  uv: [],
  index: [],
})

/** Append the cube of a node, moved into the space of its parent. */
function append(shape: Shape, gltf: Gltf, data: Buffer, node: Node) {
  const turn = node.rotation ?? [0, 0, 0, 1]
  const at = node.translation ?? [0, 0, 0]
  const scale = node.scale ?? [1, 1, 1]
  for (const { attributes, indices } of gltf.meshes[node.mesh!]!.primitives) {
    const first = shape.position.length / 3
    const position = read(gltf, data, attributes.POSITION!)
    const normal = read(gltf, data, attributes.NORMAL!)
    for (let i = 0; i < position.length; i += 3) {
      const point = rotate(
        [0, 1, 2].map((axis) => position[i + axis]! * scale[axis]!),
        turn,
      )
      shape.position.push(...point.map((value, axis) => value + at[axis]!))
      shape.normal.push(...rotate(normal.slice(i, i + 3), turn))
    }
    shape.uv.push(...read(gltf, data, attributes.TEXCOORD_0!))
    shape.index.push(...read(gltf, data, indices).map((i) => i + first))
  }
}

/**
 * The delivery draws the crown patch of the player on red, the colour of the
 * taken kingdom: turn the red of that piece to the player's blue.
 */
function bluePatch({ gltf, data }: ReturnType<typeof load>) {
  const { width, height, data: rgba } = decodePng(decode(gltf.images[0]!.uri))
  const done = new Set<number>()
  const faces = gltf.nodes
    .filter(({ name }) => name.startsWith(`${CROWN_PATCH}__`))
    .flatMap(({ children = [] }) => children)
    .flatMap((child) => gltf.meshes[gltf.nodes[child]!.mesh!]!.primitives)
    .flatMap(({ attributes }) => {
      const uv = read(gltf, data, attributes.TEXCOORD_0!)
      // Four corners a face, two numbers a corner.
      return Array.from({ length: uv.length / 8 }, (_, at) =>
        uv.slice(at * 8, at * 8 + 8),
      )
    })
  if (!faces.length) throw new Error(`No ${CROWN_PATCH} in the delivery`)
  for (const face of faces) {
    const xs = [0, 2, 4, 6].map((i) => face[i]! * width)
    const ys = [1, 3, 5, 7].map((i) => face[i]! * height)
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
      for (let x = Math.floor(Math.min(...xs)); x < Math.max(...xs); x++) {
        const at = (y * width + x) * 4
        const [r, g, b] = [rgba[at]!, rgba[at + 1]!, rgba[at + 2]!]
        if (done.has(at) || r <= 110 || g >= 60 || b >= 70) continue
        done.add(at)
        rgba.set([b, Math.min(255, g * 2), r], at)
      }
    }
  }
  const png = encodePng(width, height, rgba).toString('base64')
  gltf.images[0]!.uri = `data:image/png;base64,${png}`
}

/** Collects the binary chunk and the accessors of one glb. */
class Glb {
  chunks: Buffer[] = []
  length = 0
  views: object[] = []
  accessors: object[] = []
  meshes: object[] = []

  view(data: Buffer, target?: number) {
    const padding = (4 - (data.length % 4)) % 4
    this.views.push({
      buffer: 0,
      byteOffset: this.length,
      byteLength: data.length,
      ...(target ? { target } : {}),
    })
    this.chunks.push(data, Buffer.alloc(padding))
    this.length += data.length + padding
    return this.views.length - 1
  }

  accessor(values: number[], type: string, integer = false, bounds = false) {
    const width = WIDTHS[type]!
    const data = Buffer.alloc(values.length * (integer ? 2 : 4))
    values.forEach((value, i) => {
      if (integer) data.writeUInt16LE(value, i * 2)
      else data.writeFloatLE(value, i * 4)
    })
    const range = (pick: (...items: number[]) => number) =>
      Array.from({ length: width }, (_, axis) =>
        values
          .filter((_, i) => i % width === axis)
          .reduce((found, value) => Math.fround(pick(found, value))),
      )
    this.accessors.push({
      bufferView: this.view(data, integer ? 34963 : undefined),
      componentType: integer ? UNSIGNED_SHORT : FLOAT,
      count: values.length / width,
      type,
      ...(bounds ? { min: range(Math.min), max: range(Math.max) } : {}),
    })
    return this.accessors.length - 1
  }

  /** One mesh of a primitive per material used, `null` without any cube. */
  mesh(name: string, shapes: Shape[]) {
    const primitives = shapes.flatMap((shape, material) =>
      shape.index.length
        ? [
            {
              attributes: {
                POSITION: this.accessor(shape.position, 'VEC3', false, true),
                NORMAL: this.accessor(shape.normal, 'VEC3'),
                TEXCOORD_0: this.accessor(shape.uv, 'VEC2'),
              },
              indices: this.accessor(shape.index, 'SCALAR', true),
              material,
            },
          ]
        : [],
    )
    if (!primitives.length) return null
    this.meshes.push({ name, primitives })
    return this.meshes.length - 1
  }

  write(
    path: string,
    { nodes, roots, image, sampler, animations }: Record<string, unknown>,
  ) {
    const texture = this.view(image as Buffer)
    const base = {
      pbrMetallicRoughness: {
        metallicFactor: 0,
        roughnessFactor: 1,
        baseColorTexture: { index: 0 },
      },
      alphaMode: 'MASK',
      alphaCutoff: 0.05,
      doubleSided: true,
    }
    const materials = [
      { ...base, name: KINDS[0] },
      {
        ...base,
        name: KINDS[1],
        emissiveTexture: { index: 0 },
        emissiveFactor: [1, 1, 1],
      },
      {
        ...base,
        name: KINDS[2],
        alphaMode: 'BLEND',
        pbrMetallicRoughness: {
          ...base.pbrMetallicRoughness,
          baseColorFactor: [1, 1, 1, 0.5],
        },
      },
    ]
    const json = Buffer.from(
      JSON.stringify({
        asset: { version: '2.0', generator: 'import-wardrobe' },
        scene: 0,
        scenes: [{ nodes: roots }],
        nodes,
        meshes: this.meshes,
        materials,
        textures: [{ sampler: 0, source: 0 }],
        samplers: [sampler],
        images: [{ bufferView: texture, mimeType: 'image/png' }],
        ...(animations ? { animations } : {}),
        accessors: this.accessors,
        bufferViews: this.views,
        buffers: [{ byteLength: this.length }],
      }),
    )
    const text = Buffer.concat([
      json,
      Buffer.alloc((4 - (json.length % 4)) % 4, ' '),
    ])
    const header = Buffer.alloc(20)
    header.write('glTF', 0)
    header.writeUInt32LE(2, 4)
    header.writeUInt32LE(28 + text.length + this.length, 8)
    header.writeUInt32LE(text.length, 12)
    header.write('JSON', 16)
    const binary = Buffer.alloc(8)
    binary.writeUInt32LE(this.length, 0)
    binary.write('BIN\0', 4)
    writeFileSync(path, Buffer.concat([header, text, binary, ...this.chunks]))
  }
}

function load(path: string) {
  const gltf = JSON.parse(readFileSync(path, 'utf8')) as Gltf
  return { gltf, data: decode(gltf.buffers[0]!.uri) }
}

/** Names of the piece groups, and the cubes under each. */
function piecesOf(gltf: Gltf) {
  return gltf.nodes.filter(({ name }) => name.includes('__'))
}

function writePieces(path: string, source: ReturnType<typeof load>) {
  const { gltf, data } = source
  const glb = new Glb()
  const nodes: Node[] = []
  for (const group of piecesOf(gltf)) {
    const shapes = KINDS.map(emptyShape)
    for (const child of group.children ?? []) {
      const cube = gltf.nodes[child]!
      if (cube.mesh === undefined) {
        throw new Error(`${group.name}: nested group ${cube.name}`)
      }
      append(shapes[kindOf(cube.name)]!, gltf, data, cube)
    }
    const mesh = glb.mesh(group.name, shapes)
    if (mesh !== null) nodes.push({ name: group.name, mesh })
  }
  glb.write(path, {
    nodes,
    roots: nodes.map((_, i) => i),
    image: decode(gltf.images[0]!.uri),
    sampler: gltf.samplers[0],
  })
}

/** The skeleton with the cubes of the body alone, and every clip. */
function writeSoldier(path: string, source: ReturnType<typeof load>) {
  const { gltf, data } = source
  const glb = new Glb()
  const nodes: Node[] = []
  const kept = new Map<number, number>()
  const keep = (index: number): number => {
    const node = gltf.nodes[index]!
    const copy: Node = { ...node, children: [] }
    const at = nodes.push(copy) - 1
    kept.set(index, at)
    const body = emptyShape()
    for (const child of node.children ?? []) {
      const next = gltf.nodes[child]!
      if (next.name.includes('__')) continue
      if (next.mesh === undefined) copy.children!.push(keep(child))
      else append(body, gltf, data, next)
    }
    const name = `body_${node.name}`
    const mesh = glb.mesh(name, [body])
    if (mesh !== null) copy.children!.push(nodes.push({ name, mesh }) - 1)
    if (!copy.children!.length) delete copy.children
    return at
  }
  const roots = gltf.scenes[0]!.nodes.map(keep)
  const animations = gltf.animations.map(({ name, samplers, channels }) => {
    const times = new Map<number, number>()
    return {
      name,
      samplers: samplers.map(({ input, output, interpolation }) => {
        let time = times.get(input)
        if (time === undefined) {
          time = glb.accessor(read(gltf, data, input), 'SCALAR', false, true)
          times.set(input, time)
        }
        return {
          input: time,
          output: glb.accessor(
            read(gltf, data, output),
            gltf.accessors[output]!.type,
          ),
          interpolation,
        }
      }),
      channels: channels.map(({ sampler, target }) => ({
        sampler,
        target: { ...target, node: kept.get(target.node)! },
      })),
    }
  })
  glb.write(path, {
    nodes,
    roots,
    image: decode(gltf.images[0]!.uri),
    sampler: gltf.samplers[0],
    animations,
  })
}

interface Delivery {
  emplacements: string[]
  collections: {
    id: string
    nom: string
    categorie: string
    vestiaire: string
    catalogue: string
    tenues: { num: number; nom: string; pieces: Record<string, string> }[]
  }[]
}

const root = process.argv[2]
if (!root) throw new Error('Missing the unzipped wardrobe folder')
const delivery = JSON.parse(
  readFileSync(join(root, 'collections.json'), 'utf8'),
) as Delivery
// The accented names are only in the readable list.
const names = new Map(
  [
    ...readFileSync(join(root, 'COLLECTIONS.txt'), 'utf8').matchAll(
      /(\w+_\d\d) \(((?:[^()]|\([^()]*\))*)\)/g,
    ),
  ].map((match) => [match[1]!, match[2]!]),
)

mkdirSync(PIECES, { recursive: true })
const collections = delivery.collections.map((collection, at) => {
  const file = FILES[collection.id]
  if (!file) throw new Error(`Unknown collection: ${collection.id}`)
  const source = load(join(root, collection.vestiaire))
  if (at === 0) bluePatch(source)
  writePieces(join(PIECES, `${file}.glb`), source)
  if (at === 0) writeSoldier(join(MODELS, 'player-soldier.glb'), source)
  const { pieces } = JSON.parse(
    readFileSync(join(root, collection.catalogue), 'utf8'),
  ) as { pieces: { id: string; emplacement: string }[] }
  return {
    id: collection.id,
    file,
    name: collection.nom,
    category: collection.categorie,
    pieces: pieces.map(({ id, emplacement }) => {
      const name = id === CROWN_PATCH ? 'Couronne bleue' : names.get(id)
      if (!name) throw new Error(`${id} has no name in COLLECTIONS.txt`)
      return { id, slot: emplacement, name }
    }),
    outfits: collection.tenues.map(({ num, nom, pieces: worn }) => ({
      number: num,
      name: nom,
      pieces: worn,
    })),
  }
})
writeFileSync(
  CATALOGUE,
  `${JSON.stringify({ slots: delivery.emplacements, collections }, null, 2)}\n`,
)
console.log(
  `${collections.length} collections, ` +
    `${collections.reduce((n, c) => n + c.pieces.length, 0)} pieces`,
)
