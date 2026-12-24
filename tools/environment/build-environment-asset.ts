#!/usr/bin/env node
// Builds an environmental model deliverable from its Blockbench source:
//
// - exports the `public/assets/models/environment/<category>/<slug>.glb`
//   file (glTF 2.0, embedded texture, one node per Blockbench group, 1 unit =
//   1 metre, +Y up, nearest-neighbour sampler);
// - renders the 256x256 transparent PNG preview in
//   `public/assets/models/environment/previews/<category>/<slug>.png` from the
//   exported geometry, with a fixed orthographic three-quarter front view.
//
// Usage: node tools/environment/build-environment-asset.ts <slug>

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync, inflateSync } from 'node:zlib'
import type {
  Accessor,
  BbCube,
  BbModel,
  BbOutlinerEntry,
  BufferView,
  FaceDirection,
  GltfMesh,
  GltfNode,
} from '../character/glb-common.ts'

/** A cube as its two corners. */
interface Extent {
  x1: number
  y1: number
  z1: number
  x2: number
  y2: number
  z2: number
}

/** The parts of an environment `.bbmodel` read here. */
type Project = Omit<BbModel, 'groups' | 'elements' | 'outliner'> & {
  resolution?: { width: number; height: number }
  groups?: BbModel['groups']
  elements?: (BbCube & { export?: boolean; inflate?: number })[]
  outliner?: BbOutlinerEntry[]
}

interface Image {
  width: number
  height: number
  data: Uint8Array
}

interface TextureInfo {
  png: Buffer
  image: Image
  name: string
}

interface Quad {
  corners: number[][]
  uvs: number[][]
  normal: number[]
}

interface Faces {
  groups: Map<string, Quad[]>
  pivots: Map<string, number[]>
  texWidth: number
  texHeight: number
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const MODELS_DIR = join(ROOT, 'public', 'assets', 'models', 'environment')
const UNITS_PER_METER = 16
const PREVIEW_SIZE = 256
const PREVIEW_FILL = 0.84
const SUPERSAMPLE = 2
const VIEW_DIRECTION = normalize([0.82, 0.62, -1])
const LIGHT_DIRECTION = normalize([-0.35, 0.85, -0.4])

// Face corner layout: the UV rectangle is read as the face is seen from
// outside (top-left, top-right, bottom-right, bottom-left).
const FACE_CORNERS: Record<FaceDirection, (a: Extent) => number[][]> = {
  north: (a) => [
    [a.x2, a.y2, a.z1],
    [a.x1, a.y2, a.z1],
    [a.x1, a.y1, a.z1],
    [a.x2, a.y1, a.z1],
  ],
  south: (a) => [
    [a.x1, a.y2, a.z2],
    [a.x2, a.y2, a.z2],
    [a.x2, a.y1, a.z2],
    [a.x1, a.y1, a.z2],
  ],
  east: (a) => [
    [a.x2, a.y2, a.z2],
    [a.x2, a.y2, a.z1],
    [a.x2, a.y1, a.z1],
    [a.x2, a.y1, a.z2],
  ],
  west: (a) => [
    [a.x1, a.y2, a.z1],
    [a.x1, a.y2, a.z2],
    [a.x1, a.y1, a.z2],
    [a.x1, a.y1, a.z1],
  ],
  up: (a) => [
    [a.x1, a.y2, a.z1],
    [a.x2, a.y2, a.z1],
    [a.x2, a.y2, a.z2],
    [a.x1, a.y2, a.z2],
  ],
  down: (a) => [
    [a.x1, a.y1, a.z2],
    [a.x2, a.y1, a.z2],
    [a.x2, a.y1, a.z1],
    [a.x1, a.y1, a.z1],
  ],
}
const FACE_NORMALS = {
  north: [0, 0, -1],
  south: [0, 0, 1],
  east: [1, 0, 0],
  west: [-1, 0, 0],
  up: [0, 1, 0],
  down: [0, -1, 0],
}

function normalize(vector: number[]) {
  const length = Math.hypot(...vector) || 1
  return vector.map((value) => value / length)
}

function dot(a: number[], b: number[]) {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!
}

function cross(a: number[], b: number[]) {
  return [
    a[1]! * b[2]! - a[2]! * b[1]!,
    a[2]! * b[0]! - a[0]! * b[2]!,
    a[0]! * b[1]! - a[1]! * b[0]!,
  ]
}

function rotateVector(vector: number[], rotation: number[]) {
  let [x, y, z] = vector as [number, number, number]
  const [rx, ry, rz] = rotation.map((degrees) => (degrees * Math.PI) / 180) as [
    number,
    number,
    number,
  ]
  const cosZ = Math.cos(rz)
  const sinZ = Math.sin(rz)
  ;[x, y] = [x * cosZ - y * sinZ, x * sinZ + y * cosZ]
  const cosY = Math.cos(ry)
  const sinY = Math.sin(ry)
  ;[x, z] = [x * cosY + z * sinY, -x * sinY + z * cosY]
  const cosX = Math.cos(rx)
  const sinX = Math.sin(rx)
  ;[y, z] = [y * cosX - z * sinX, y * sinX + z * cosX]
  return [x, y, z]
}

// Blockbench element rotations (degrees, around the element origin) keep the
// cube axis-aligned when zero, so existing sources without rotation are
// unchanged. Rotated cubes are rotated corner by corner for the export and
// the preview.
function placeCorner(
  corner: number[],
  origin: number[],
  rotation: number[] | null | undefined,
) {
  if (!rotation) return corner
  const local = rotateVector(
    [corner[0]! - origin[0]!, corner[1]! - origin[1]!, corner[2]! - origin[2]!],
    rotation,
  )
  return [
    local[0]! + origin[0]!,
    local[1]! + origin[1]!,
    local[2]! + origin[2]!,
  ]
}

// --- PNG ------------------------------------------------------------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let index = 0; index < 256; index += 1) {
    let value = index
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
    }
    table[index] = value >>> 0
  }
  return table
})()

function crc32(buffer: Uint8Array) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function paeth(a: number, b: number, c: number) {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  if (pa <= pb && pa <= pc) return a
  if (pb <= pc) return b
  return c
}

function decodePng(buffer: Buffer): Image {
  let offset = 8
  let width = 0
  let height = 0
  let colorType = 6
  let bitDepth = 8
  let palette: Buffer | null = null
  let transparency: Buffer | null = null
  const idat: Buffer[] = []

  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.toString('ascii', offset + 4, offset + 8)
    const data = buffer.subarray(offset + 8, offset + 8 + length)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      bitDepth = data[8]!
      colorType = data[9]!
      if (data[12] !== 0) throw new Error('interlaced PNG is not supported')
    } else if (type === 'PLTE') {
      palette = data
    } else if (type === 'tRNS') {
      transparency = data
    } else if (type === 'IDAT') {
      idat.push(data)
    } else if (type === 'IEND') {
      break
    }
    offset += length + 12
  }
  if (bitDepth !== 8) throw new Error(`unsupported PNG bit depth ${bitDepth}`)

  const channels = ({ 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 } as Record<number, number>)[
    colorType!
  ]!
  const stride = width * channels
  const raw = inflateSync(Buffer.concat(idat))
  const pixels = new Uint8Array(stride * height)

  for (let row = 0; row < height; row += 1) {
    const filter = raw[row * (stride + 1)]!
    const source = row * (stride + 1) + 1
    const target = row * stride
    for (let index = 0; index < stride; index += 1) {
      const left = index >= channels ? pixels[target + index - channels]! : 0
      const up = row > 0 ? pixels[target - stride + index]! : 0
      const upLeft =
        row > 0 && index >= channels
          ? pixels[target - stride + index - channels]!
          : 0
      const value = raw[source + index]!
      let restored = value
      if (filter === 1) restored = value + left
      else if (filter === 2) restored = value + up
      else if (filter === 3) restored = value + ((left + up) >> 1)
      else if (filter === 4) restored = value + paeth(left, up, upLeft)
      pixels[target + index] = restored & 0xff
    }
  }

  const rgba = new Uint8Array(width * height * 4)
  for (let index = 0; index < width * height; index += 1) {
    if (colorType === 6) {
      rgba.set(pixels.subarray(index * 4, index * 4 + 4), index * 4)
    } else if (colorType === 2) {
      rgba.set(pixels.subarray(index * 3, index * 3 + 3), index * 4)
      rgba[index * 4 + 3] = 255
    } else if (colorType === 0) {
      const grey = pixels[index]!
      rgba.set([grey, grey, grey, 255], index * 4)
    } else if (colorType === 4) {
      const grey = pixels[index * 2]!
      rgba.set([grey, grey, grey, pixels[index * 2 + 1]!], index * 4)
    } else if (colorType === 3) {
      const entry = pixels[index]!
      rgba.set(
        [
          palette![entry * 3]!,
          palette![entry * 3 + 1]!,
          palette![entry * 3 + 2]!,
          transparency && entry < transparency.length
            ? transparency[entry]!
            : 255,
        ],
        index * 4,
      )
    }
  }
  return { width, height, data: rgba }
}

function encodePng(width: number, height: number, rgba: Uint8Array) {
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let row = 0; row < height; row += 1) {
    raw[row * (stride + 1)] = 0
    Buffer.from(rgba.buffer, rgba.byteOffset + row * stride, stride).copy(
      raw,
      row * (stride + 1) + 1,
    )
  }
  const chunk = (type: string, data: Buffer) => {
    const length = Buffer.alloc(4)
    length.writeUInt32BE(data.length)
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(body))
    return Buffer.concat([length, body, crc])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 6
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// --- Blockbench source ----------------------------------------------------

function findModel(categoryArgument?: string) {
  const slug = process.argv[2]
  if (!slug) {
    console.error('usage: build-environment-asset.ts <slug> [category]')
    process.exit(1)
  }
  const categories = categoryArgument
    ? [categoryArgument]
    : readdirSync(MODELS_DIR).filter((entry) => /^\d\d-/.test(entry))
  for (const category of categories) {
    const sourcePath = join(MODELS_DIR, category, 'sources', `${slug}.bbmodel`)
    if (existsSync(sourcePath)) {
      return {
        slug,
        category,
        sourcePath,
        exportPath: join(MODELS_DIR, category, `${slug}.glb`),
        previewPath: join(MODELS_DIR, 'previews', category, `${slug}.png`),
      }
    }
  }
  console.error(`build-environment-asset: no Blockbench source for ${slug}`)
  process.exit(1)
}

function readTexture(project: Project): TextureInfo {
  const texture = project.textures?.[0]
  if (!texture) throw new Error('the Blockbench source has no texture')
  const match = /^data:image\/png;base64,(.+)$/s.exec(texture.source ?? '')
  if (!match) throw new Error('the embedded texture is not a PNG data URI')
  const png = Buffer.from(match[1]!, 'base64')
  return { png, image: decodePng(png), name: texture.name }
}

function collectFaces(project: Project, textureInfo: TextureInfo): Faces {
  const resolution = project.resolution ?? { width: 512, height: 512 }
  const texWidth = textureInfo.image.width || resolution.width
  const texHeight = textureInfo.image.height || resolution.height
  const groupNames = new Map<string, string>()
  for (const group of project.groups ?? []) {
    groupNames.set(group.uuid, group.name)
  }
  const elementGroup = new Map<string, string>()
  const walk = (nodes: BbOutlinerEntry[] | undefined, name: string) => {
    for (const node of nodes ?? []) {
      if (typeof node === 'string') {
        elementGroup.set(node, name)
      } else {
        const groupName = groupNames.get(node.uuid) ?? name
        walk(node.children, groupName)
      }
    }
  }
  walk(project.outliner, 'model')

  const groups = new Map<string, Quad[]>()
  for (const element of project.elements ?? []) {
    if (element.type !== 'cube' || element.export === false) continue
    const inflate = element.inflate ?? 0
    const box = {
      x1: element.from[0] - inflate,
      y1: element.from[1] - inflate,
      z1: element.from[2] - inflate,
      x2: element.to[0] + inflate,
      y2: element.to[1] + inflate,
      z2: element.to[2] + inflate,
    }
    const groupName = elementGroup.get(element.uuid) ?? 'model'
    if (!groups.has(groupName)) groups.set(groupName, [])
    const rotation = element.rotation
    const hasRotation =
      Array.isArray(rotation) && rotation.some((degrees) => degrees !== 0)
    const origin = element.origin ?? [0, 0, 0]
    for (const [faceName, face] of Object.entries(element.faces ?? {})) {
      if (!face || face.texture === null || face.texture === undefined) continue
      const corners = FACE_CORNERS[faceName as FaceDirection](box).map(
        (corner) =>
          placeCorner(corner, origin, hasRotation ? rotation : null).map(
            (value) => value / UNITS_PER_METER,
          ),
      )
      // A textured face of a Blockbench cube always has its UV rectangle.
      const [u1, v1, u2, v2] = face.uv as [number, number, number, number]
      const uvs = [
        [u1 / texWidth, v1 / texHeight],
        [u2 / texWidth, v1 / texHeight],
        [u2 / texWidth, v2 / texHeight],
        [u1 / texWidth, v2 / texHeight],
      ]
      const normal = hasRotation
        ? rotateVector(FACE_NORMALS[faceName as FaceDirection], rotation!)
        : FACE_NORMALS[faceName as FaceDirection]
      const [p0, p1, p2] = corners as [number[], number[], number[]]
      const computed = cross(
        [p1[0]! - p0[0]!, p1[1]! - p0[1]!, p1[2]! - p0[2]!],
        [p2[0]! - p0[0]!, p2[1]! - p0[1]!, p2[2]! - p0[2]!],
      )
      if (dot(computed, normal) < 0) {
        corners.reverse()
        uvs.reverse()
      }
      groups.get(groupName)!.push({ corners, uvs, normal })
    }
  }
  // Groups that move in game (rotor, door leaves) keep their Blockbench origin
  // as the node pivot; every other group stays at the model origin.
  const pivots = new Map<string, number[]>()
  for (const group of project.groups ?? []) {
    if (/^(rotor|door_)/.test(group.name) && group.origin) {
      pivots.set(
        group.name,
        group.origin.map((value) => value / UNITS_PER_METER),
      )
    }
  }
  return { groups, pivots, texWidth, texHeight }
}

// --- GLB ------------------------------------------------------------------

function buildGlb({
  slug,
  textureInfo,
  faces,
}: {
  slug: string
  textureInfo: TextureInfo
  faces: Faces
}) {
  const chunks: Buffer[] = []
  const bufferViews: BufferView[] = []
  const accessors: Accessor[] = []
  const meshes: (GltfMesh & { primitives: { mode: number }[] })[] = []
  const nodes: GltfNode[] = []
  let byteLength = 0
  const push = (typedArray: NodeJS.TypedArray, target?: number) => {
    const buffer = Buffer.from(
      typedArray.buffer,
      typedArray.byteOffset,
      typedArray.byteLength,
    )
    const padding = (4 - (byteLength % 4)) % 4
    if (padding) {
      chunks.push(Buffer.alloc(padding))
      byteLength += padding
    }
    bufferViews.push({
      buffer: 0,
      byteOffset: byteLength,
      byteLength: buffer.length,
      ...(target ? { target } : {}),
    })
    chunks.push(buffer)
    const index = bufferViews.length - 1
    byteLength += buffer.length
    return index
  }

  const materialName = slug.replace(/-/g, '_')
  const childIndices: number[] = []
  for (const [groupName, quads] of faces.groups) {
    const pivot = faces.pivots.get(groupName) ?? [0, 0, 0]
    const positions: number[] = []
    const normals: number[] = []
    const uvs: number[] = []
    const indices: number[] = []
    let vertex = 0
    for (const quad of quads) {
      for (let corner = 0; corner < 4; corner += 1) {
        positions.push(
          ...quad.corners[corner]!.map((value, axis) => value - pivot[axis]!),
        )
        normals.push(...quad.normal)
        uvs.push(...quad.uvs[corner]!)
      }
      indices.push(
        vertex,
        vertex + 1,
        vertex + 2,
        vertex,
        vertex + 2,
        vertex + 3,
      )
      vertex += 4
    }
    const positionData = new Float32Array(positions)
    const positionView = push(positionData, 34962)
    const normalView = push(new Float32Array(normals), 34962)
    const uvView = push(new Float32Array(uvs), 34962)
    const indexData =
      vertex > 65535 ? new Uint32Array(indices) : new Uint16Array(indices)
    const indexView = push(indexData, 34963)

    const min = [Infinity, Infinity, Infinity]
    const max = [-Infinity, -Infinity, -Infinity]
    for (let index = 0; index < positionData.length; index += 3) {
      for (let axis = 0; axis < 3; axis += 1) {
        min[axis] = Math.min(min[axis]!, positionData[index + axis]!)
        max[axis] = Math.max(max[axis]!, positionData[index + axis]!)
      }
    }
    const positionAccessor = accessors.push({
      bufferView: positionView,
      componentType: 5126,
      count: vertex,
      type: 'VEC3',
      min,
      max,
    })
    const normalAccessor = accessors.push({
      bufferView: normalView,
      componentType: 5126,
      count: vertex,
      type: 'VEC3',
    })
    const uvAccessor = accessors.push({
      bufferView: uvView,
      componentType: 5126,
      count: vertex,
      type: 'VEC2',
    })
    const indexAccessor = accessors.push({
      bufferView: indexView,
      componentType: vertex > 65535 ? 5125 : 5123,
      count: indices.length,
      type: 'SCALAR',
    })
    meshes.push({
      name: groupName,
      primitives: [
        {
          attributes: {
            POSITION: positionAccessor - 1,
            NORMAL: normalAccessor - 1,
            TEXCOORD_0: uvAccessor - 1,
          },
          indices: indexAccessor - 1,
          material: 0,
          mode: 4,
        },
      ],
    })
    childIndices.push(nodes.length)
    nodes.push({
      name: groupName,
      mesh: meshes.length - 1,
      ...(faces.pivots.has(groupName) ? { translation: pivot } : {}),
    })
  }

  const imageView = push(textureInfo.png)
  nodes.push({ name: slug, children: childIndices })

  const json = {
    asset: {
      version: '2.0',
      generator: 'blockbench 5.2 / pixel-siege environment exporter',
    },
    scene: 0,
    scenes: [{ name: slug, nodes: [nodes.length - 1] }],
    nodes,
    meshes,
    materials: [
      {
        name: materialName,
        pbrMetallicRoughness: {
          baseColorTexture: { index: 0 },
          metallicFactor: 0,
          roughnessFactor: 1,
        },
      },
    ],
    textures: [{ name: textureInfo.name, sampler: 0, source: 0 }],
    images: [
      {
        name: textureInfo.name,
        mimeType: 'image/png',
        bufferView: imageView,
      },
    ],
    samplers: [
      {
        magFilter: 9728,
        minFilter: 9728,
        wrapS: 33071,
        wrapT: 33071,
      },
    ],
    accessors,
    bufferViews,
    buffers: [{ byteLength: 0 }],
  }

  const bin = Buffer.concat(chunks)
  const binPadding = (4 - (bin.length % 4)) % 4
  const binChunk = Buffer.concat([bin, Buffer.alloc(binPadding)])
  json.buffers[0]!.byteLength = binChunk.length

  let jsonBuffer: Buffer = Buffer.from(JSON.stringify(json), 'utf8')
  const jsonPadding = (4 - (jsonBuffer.length % 4)) % 4
  jsonBuffer = Buffer.concat([jsonBuffer, Buffer.alloc(jsonPadding, 0x20)])

  const header = Buffer.alloc(12)
  header.writeUInt32LE(0x46546c67, 0)
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(12 + 8 + jsonBuffer.length + 8 + binChunk.length, 8)
  const jsonHeader = Buffer.alloc(8)
  jsonHeader.writeUInt32LE(jsonBuffer.length, 0)
  jsonHeader.writeUInt32LE(0x4e4f534a, 4)
  const binHeader = Buffer.alloc(8)
  binHeader.writeUInt32LE(binChunk.length, 0)
  binHeader.writeUInt32LE(0x004e4942, 4)
  return {
    buffer: Buffer.concat([
      header,
      jsonHeader,
      jsonBuffer,
      binHeader,
      binChunk,
    ]),
    stats: { nodes: childIndices.length, materials: 1 },
  }
}

// --- Preview --------------------------------------------------------------

function renderPreview(faces: Faces, textureInfo: TextureInfo) {
  const size = PREVIEW_SIZE * SUPERSAMPLE
  const triangles: Quad[] = []
  const points: number[][] = []
  for (const quads of faces.groups.values()) {
    for (const quad of quads) {
      for (const corner of quad.corners) points.push(corner)
      // Split the quad along its diagonal exactly like the GLB indices
      // (0, 1, 2) and (0, 2, 3); rendering a single triangle leaves a
      // triangular hole for every face of the model.
      for (const split of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        triangles.push({
          corners: split.map((corner) => quad.corners[corner]!),
          uvs: split.map((corner) => quad.uvs[corner]!),
          normal: quad.normal,
        })
      }
    }
  }

  const worldUp = [0, 1, 0]
  const forward = VIEW_DIRECTION.map((value) => -value)
  const right = normalize(cross(forward, worldUp))
  const up = cross(right, forward)

  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (const point of points) {
    for (let axis = 0; axis < 3; axis += 1) {
      min[axis] = Math.min(min[axis]!, point[axis]!)
      max[axis] = Math.max(max[axis]!, point[axis]!)
    }
  }
  const center = min.map((value, axis) => (value + max[axis]!) / 2)
  const project = (point: number[]): [number, number, number] => {
    const local = [
      point[0]! - center[0]!,
      point[1]! - center[1]!,
      point[2]! - center[2]!,
    ]
    return [dot(local, right), dot(local, up), dot(local, forward)]
  }

  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const point of points) {
    const [x, y] = project(point)
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minY = Math.min(minY, y)
    maxY = Math.max(maxY, y)
  }
  const scale = (size * PREVIEW_FILL) / Math.max(maxX - minX, maxY - minY, 1e-6)
  const midX = (minX + maxX) / 2
  const midY = (minY + maxY) / 2

  const color = new Float32Array(size * size * 4)
  const depth = new Float32Array(size * size).fill(Infinity)
  const { width: texWidth, height: texHeight, data: texels } = textureInfo.image

  for (const triangle of triangles) {
    if (dot(triangle.normal, VIEW_DIRECTION) <= 0.001) continue
    const projected = triangle.corners.map(project)
    const screen = projected.map(([x, y, z]) => [
      (x - midX) * scale + size / 2,
      size / 2 - (y - midY) * scale,
      z,
    ])
    const [[x0, y0, z0], [x1, y1, z1], [x2, y2, z2]] = screen as [
      [number, number, number],
      [number, number, number],
      [number, number, number],
    ]
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
    if (Math.abs(area) < 1e-9) continue
    const light = Math.max(0, dot(triangle.normal, LIGHT_DIRECTION))
    const shade = 0.62 + 0.38 * light
    const startX = Math.max(0, Math.floor(Math.min(x0, x1, x2)))
    const endX = Math.min(size - 1, Math.ceil(Math.max(x0, x1, x2)))
    const startY = Math.max(0, Math.floor(Math.min(y0, y1, y2)))
    const endY = Math.min(size - 1, Math.ceil(Math.max(y0, y1, y2)))
    for (let py = startY; py <= endY; py += 1) {
      for (let px = startX; px <= endX; px += 1) {
        const cx = px + 0.5
        const cy = py + 0.5
        const w0 = ((x1 - cx) * (y2 - cy) - (x2 - cx) * (y1 - cy)) / area
        const w1 = ((x2 - cx) * (y0 - cy) - (x0 - cx) * (y2 - cy)) / area
        const w2 = 1 - w0 - w1
        if (w0 < 0 || w1 < 0 || w2 < 0) continue
        const z = w0 * z0 + w1 * z1 + w2 * z2
        const index = py * size + px
        if (z >= depth[index]!) continue
        const [uv0, uv1, uv2] = triangle.uvs as [number[], number[], number[]]
        const u = w0 * uv0[0]! + w1 * uv1[0]! + w2 * uv2[0]!
        const v = w0 * uv0[1]! + w1 * uv1[1]! + w2 * uv2[1]!
        const tx = Math.min(texWidth - 1, Math.max(0, Math.floor(u * texWidth)))
        const ty = Math.min(
          texHeight - 1,
          Math.max(0, Math.floor(v * texHeight)),
        )
        const texel = (ty * texWidth + tx) * 4
        const alpha = texels[texel + 3]! / 255
        if (alpha <= 0) continue
        depth[index] = z
        color[index * 4] = texels[texel]! * shade * alpha
        color[index * 4 + 1] = texels[texel + 1]! * shade * alpha
        color[index * 4 + 2] = texels[texel + 2]! * shade * alpha
        color[index * 4 + 3] = 255 * alpha
      }
    }
  }

  const output = new Uint8Array(PREVIEW_SIZE * PREVIEW_SIZE * 4)
  for (let y = 0; y < PREVIEW_SIZE; y += 1) {
    for (let x = 0; x < PREVIEW_SIZE; x += 1) {
      let r = 0
      let g = 0
      let b = 0
      let a = 0
      for (let sy = 0; sy < SUPERSAMPLE; sy += 1) {
        for (let sx = 0; sx < SUPERSAMPLE; sx += 1) {
          const index =
            ((y * SUPERSAMPLE + sy) * size + x * SUPERSAMPLE + sx) * 4
          r += color[index]!
          g += color[index + 1]!
          b += color[index + 2]!
          a += color[index + 3]!
        }
      }
      const samples = SUPERSAMPLE * SUPERSAMPLE
      const alpha = a / samples
      const out = (y * PREVIEW_SIZE + x) * 4
      if (alpha <= 0) continue
      output[out] = Math.round(Math.min(255, r / (alpha / 255) / samples))
      output[out + 1] = Math.round(Math.min(255, g / (alpha / 255) / samples))
      output[out + 2] = Math.round(Math.min(255, b / (alpha / 255) / samples))
      output[out + 3] = Math.round(alpha)
    }
  }
  return encodePng(PREVIEW_SIZE, PREVIEW_SIZE, output)
}

// --- Main -----------------------------------------------------------------

const model = findModel()
const project = JSON.parse(readFileSync(model.sourcePath, 'utf8')) as Project
const textureInfo = readTexture(project)
const faces = collectFaces(project, textureInfo)
const glb = buildGlb({ slug: model.slug, textureInfo, faces })
mkdirSync(dirname(model.exportPath), { recursive: true })
writeFileSync(model.exportPath, glb.buffer)
const preview = renderPreview(faces, textureInfo)
mkdirSync(dirname(model.previewPath), { recursive: true })
writeFileSync(model.previewPath, preview)

const triangleCount = [...faces.groups.values()].reduce(
  (total, quads) => total + quads.length * 2,
  0,
)
console.log(
  `build-environment-asset: ${model.slug} -> ${model.category}/` +
    `${model.slug}.glb (${glb.buffer.length} bytes, ${faces.groups.size} ` +
    `nodes, ${triangleCount} triangles) and previews/${model.category}/` +
    `${model.slug}.png (${preview.length} bytes)`,
)
