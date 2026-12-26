/*
 * Reads the glTF exports of the owner and writes glb files, with the cubes of a
 * part merged into one mesh so that a model costs a few draw calls.
 */
import { readFileSync, writeFileSync } from 'node:fs'

export interface Node {
  name: string
  mesh?: number
  children?: number[]
  translation?: number[]
  rotation?: number[]
  scale?: number[]
}

export interface Gltf {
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

export const decode = (uri: string) => Buffer.from(uri.split(',')[1]!, 'base64')
const FLOAT = 5126
const UNSIGNED_SHORT = 5123
const WIDTHS: Readonly<Record<string, number>> = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
}
/** Materials of the pieces: the cube names say which one. */
export const KINDS = ['solid', 'glow', 'ghost'] as const

export function kindOf(name: string) {
  if (name.includes('glow')) return 1
  return name.includes('ghost') ? 2 : 0
}

export function read(gltf: Gltf, data: Buffer, index: number): number[] {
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

export const emptyShape = (): Shape => ({
  position: [],
  normal: [],
  uv: [],
  index: [],
})

/** Append the cube of a node, moved into the space of its parent. */
export function append(shape: Shape, gltf: Gltf, data: Buffer, node: Node) {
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

/** Collects the binary chunk and the accessors of one glb. */
export class Glb {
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

export function load(path: string) {
  const gltf = JSON.parse(readFileSync(path, 'utf8')) as Gltf
  return { gltf, data: decode(gltf.buffers[0]!.uri) }
}
