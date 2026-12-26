#!/usr/bin/env node
// Renders the 256x256 transparent PNG preview of a weapon model from its
// exported `.glb` file:
//
// - reads the glTF 2.0 scene (node tree, meshes, primitives, materials and the
//   embedded atlas);
// - rasterises every triangle with a depth buffer, nearest-neighbour atlas
//   sampling and a fixed three-quarter front view;
// - writes `public/assets/models/weapons/previews/<slug>.png`.
//
// The model is never modified: only the preview is produced. The view, the
// fill ratio, the supersampling and the shading match
// `tools/environment/build-environment-asset.ts`, so weapons and environment
// models share the same presentation.
//
// Usage: node tools/weapons/render-weapon-preview.ts <slug> [--glb <path>]
//          [--out <path>] [--texture <png path>] [--upright] [--side]
//
// `--side` looks at the profile, the view of the HUD icons.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync, inflateSync } from 'node:zlib'
import type { Quat, Vec3 } from '../character/glb-common.ts'

interface Image {
  width: number
  height: number
  data: Uint8Array
}

/** The parts of the glTF JSON rendered here. */
interface Gltf {
  scene?: number
  scenes: { nodes: number[] }[]
  nodes: {
    mesh?: number
    children?: number[]
    matrix?: number[]
    translation?: Vec3
    rotation?: Quat
    scale?: Vec3
  }[]
  meshes: {
    name?: string
    primitives: {
      mode?: number
      attributes: {
        POSITION: number
        NORMAL?: number
        TEXCOORD_0?: number
        COLOR_0?: number
      }
      indices?: number
      material: number
    }[]
  }[]
  materials?: {
    emissiveFactor?: number[]
    pbrMetallicRoughness?: { baseColorFactor?: number[] }
  }[]
  images?: { bufferView?: number; uri?: string }[]
  accessors: {
    bufferView: number
    byteOffset?: number
    componentType: number
    count: number
    type: string
  }[]
  bufferViews: {
    byteOffset?: number
    byteLength: number
    byteStride?: number
  }[]
}

interface Glb {
  path: string
  json: Gltf
  binary: Buffer
}

interface Corner {
  position: Vec3
  normal: Vec3 | null
  uv: number[]
}

interface Triangle {
  corners: Corner[]
  normal: Vec3
  factor: number[]
  unlit: boolean
}

interface Scene {
  triangles: Triangle[]
  points: Vec3[]
  texture: Image | null
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const MODELS_DIR = join(ROOT, 'public', 'assets', 'models', 'weapons')
const PREVIEWS_DIR = join(MODELS_DIR, 'previews')
const PREVIEW_SIZE = 256
const PREVIEW_FILL = 0.84
const SUPERSAMPLE = 2
const VIEW_DIRECTION = normalize(
  process.argv.includes('--side') ? [1, 0.14, -0.18] : [0.86, 0.46, -1],
)
const LIGHT_DIRECTION = normalize([-0.35, 0.85, -0.4])

function normalize(vector: number[]): Vec3 {
  const length = Math.hypot(...vector) || 1
  return vector.map((value) => value / length) as Vec3
}

function dot(a: Vec3, b: Vec3) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
}

// Vertex colours and emissive factors are linear, the preview works in sRGB.
function toSrgb(value: number) {
  return value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055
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
    colorType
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

// --- GLB ------------------------------------------------------------------

const COMPONENT_SIZE: Record<number, number> = {
  5120: 1,
  5121: 1,
  5122: 2,
  5123: 2,
  5125: 4,
  5126: 4,
}
const COMPONENT_READ: Record<
  number,
  (view: DataView, offset: number) => number
> = {
  5120: (view, offset) => view.getInt8(offset),
  5121: (view, offset) => view.getUint8(offset),
  5122: (view, offset) => view.getInt16(offset, true),
  5123: (view, offset) => view.getUint16(offset, true),
  5125: (view, offset) => view.getUint32(offset, true),
  5126: (view, offset) => view.getFloat32(offset, true),
}
const TYPE_COMPONENTS: Record<string, number> = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
}

function readGlb(path: string): Glb {
  const buffer = readFileSync(path)
  if (buffer.length < 20 || buffer.readUInt32LE(0) !== 0x46546c67) {
    throw new Error(`${path}: not a GLB file`)
  }
  const jsonLength = buffer.readUInt32LE(12)
  const json = JSON.parse(
    buffer.subarray(20, 20 + jsonLength).toString('utf8'),
  ) as Gltf
  const binaryHeader = 20 + jsonLength
  const binaryLength = buffer.readUInt32LE(binaryHeader)
  const binary = buffer.subarray(
    binaryHeader + 8,
    binaryHeader + 8 + binaryLength,
  )
  return { path, json, binary }
}

function readAccessor(glb: Glb, index: number) {
  const accessor = glb.json.accessors[index]!
  const view = glb.json.bufferViews[accessor.bufferView]!
  const components = TYPE_COMPONENTS[accessor.type]!
  const size = COMPONENT_SIZE[accessor.componentType]!
  const read = COMPONENT_READ[accessor.componentType]!
  const stride = view.byteStride || components * size
  const base = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
  const dataView = new DataView(
    glb.binary.buffer,
    glb.binary.byteOffset,
    glb.binary.byteLength,
  )
  const values = new Float64Array(accessor.count * components)
  for (let item = 0; item < accessor.count; item += 1) {
    for (let component = 0; component < components; component += 1) {
      values[item * components + component] = read(
        dataView,
        base + item * stride + component * size,
      )
    }
  }
  return { values, components, count: accessor.count }
}

// --- Node transforms ------------------------------------------------------

function identity() {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
}

// Column-major 4x4 matrices, like glTF.
function multiply(a: number[], b: number[]) {
  const out = new Array<number>(16)
  for (let column = 0; column < 4; column += 1) {
    for (let row = 0; row < 4; row += 1) {
      let sum = 0
      for (let k = 0; k < 4; k += 1) {
        sum += a[k * 4 + row]! * b[column * 4 + k]!
      }
      out[column * 4 + row] = sum
    }
  }
  return out
}

function fromTranslation([x, y, z]: Vec3) {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]
}

function fromRotation([x, y, z, w]: Quat) {
  const xx = x * x
  const yy = y * y
  const zz = z * z
  const xy = x * y
  const xz = x * z
  const yz = y * z
  const wx = w * x
  const wy = w * y
  const wz = w * z
  return [
    1 - 2 * (yy + zz),
    2 * (xy + wz),
    2 * (xz - wy),
    0,
    2 * (xy - wz),
    1 - 2 * (xx + zz),
    2 * (yz + wx),
    0,
    2 * (xz + wy),
    2 * (yz - wx),
    1 - 2 * (xx + yy),
    0,
    0,
    0,
    0,
    1,
  ]
}

function fromScale([x, y, z]: Vec3) {
  return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]
}

function localMatrix(node: Gltf['nodes'][number]) {
  if (node.matrix) return node.matrix
  let matrix = identity()
  if (node.translation) {
    matrix = multiply(matrix, fromTranslation(node.translation))
  }
  if (node.rotation) matrix = multiply(matrix, fromRotation(node.rotation))
  if (node.scale) matrix = multiply(matrix, fromScale(node.scale))
  return matrix
}

function transformPoint(matrix: number[], point: Vec3): Vec3 {
  const [x, y, z] = point
  return [
    matrix[0]! * x + matrix[4]! * y + matrix[8]! * z + matrix[12]!,
    matrix[1]! * x + matrix[5]! * y + matrix[9]! * z + matrix[13]!,
    matrix[2]! * x + matrix[6]! * y + matrix[10]! * z + matrix[14]!,
  ]
}

function transformDirection(matrix: number[], direction: Vec3) {
  const [x, y, z] = direction
  return normalize([
    matrix[0]! * x + matrix[4]! * y + matrix[8]! * z,
    matrix[1]! * x + matrix[5]! * y + matrix[9]! * z,
    matrix[2]! * x + matrix[6]! * y + matrix[10]! * z,
  ])
}

// --- Scene ----------------------------------------------------------------

// A character-rigged weapon glb rests in the hanging hand: barrel down (-Y),
// top of the weapon towards -Z. This column-major +90 degrees turn around X
// stands it up again (barrel -Z, top +Y), the frame the preview camera expects.
const RIGGED_REST_TO_UPRIGHT = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1]

function readTexture(glb: Glb, textureArgument: string | null | undefined) {
  if (textureArgument) {
    return decodePng(readFileSync(textureArgument))
  }
  const image = glb.json.images?.[0]
  if (!image) return null
  if (image.bufferView !== undefined) {
    const view = glb.json.bufferViews[image.bufferView]!
    const start = view.byteOffset ?? 0
    const data = glb.binary.subarray(start, start + view.byteLength)
    return decodePng(Buffer.from(data))
  }
  if (image.uri?.startsWith('data:')) {
    const base64 = image.uri.slice(image.uri.indexOf(',') + 1)
    return decodePng(Buffer.from(base64, 'base64'))
  }
  throw new Error(`${glb.path}: unsupported image reference`)
}

function collectTriangles(glb: Glb, texture: Image | null): Scene {
  const triangles: Triangle[] = []
  const points: Vec3[] = []
  const materials = glb.json.materials ?? []
  const materialFactor = (index: number) => {
    const material = materials[index]
    const factor = material?.pbrMetallicRoughness?.baseColorFactor ?? [
      1, 1, 1, 1,
    ]
    return factor
  }

  const visit = (nodeIndex: number, parentMatrix: number[]) => {
    const node = glb.json.nodes[nodeIndex]!
    const matrix = multiply(parentMatrix, localMatrix(node))
    if (node.mesh !== undefined) {
      const mesh = glb.json.meshes[node.mesh]! // A character-rigged weapon glb embeds the character's arm and hand
      // region meshes (`character-base-arms`, `character-base-hands`): the
      // preview shows the weapon alone, like every other weapon preview.
      if (mesh.name?.startsWith('character-base-')) {
        for (const child of node.children ?? []) visit(child, matrix)
        return
      }
      for (const primitive of mesh.primitives) {
        if (primitive.mode !== undefined && primitive.mode !== 4) continue
        const positions = readAccessor(glb, primitive.attributes.POSITION)
        const normals = primitive.attributes.NORMAL
          ? readAccessor(glb, primitive.attributes.NORMAL)
          : null
        const uvs = primitive.attributes.TEXCOORD_0
          ? readAccessor(glb, primitive.attributes.TEXCOORD_0)
          : null
        const indices = primitive.indices
          ? readAccessor(glb, primitive.indices).values
          : Array.from({ length: positions.count }, (_, index) => index)
        const emissive = materials[primitive.material]?.emissiveFactor
        const unlit = emissive?.some((value) => value > 0) ?? false
        const factor = unlit
          ? [...emissive!.map(toSrgb), 1]
          : materialFactor(primitive.material)
        const colors =
          primitive.attributes.COLOR_0 !== undefined && !unlit
            ? readAccessor(glb, primitive.attributes.COLOR_0)
            : null
        const colorScale = colors
          ? glb.json.accessors[primitive.attributes.COLOR_0!]!.componentType ===
            5121
            ? 1 / 255
            : 1
          : 1
        const worldPositions = new Array<Vec3>(positions.count)
        const worldNormals = new Array<Vec3 | null>(positions.count)
        for (let index = 0; index < positions.count; index += 1) {
          const point = transformPoint(matrix, [
            positions.values[index * 3]!,
            positions.values[index * 3 + 1]!,
            positions.values[index * 3 + 2]!,
          ])
          worldPositions[index] = point
          points.push(point)
          worldNormals[index] = normals
            ? transformDirection(matrix, [
                normals.values[index * 3]!,
                normals.values[index * 3 + 1]!,
                normals.values[index * 3 + 2]!,
              ])
            : null
        }
        for (let index = 0; index < indices.length; index += 3) {
          const corners = [0, 1, 2].map((corner) => {
            const vertex = indices[index + corner]!
            return {
              position: worldPositions[vertex]!,
              normal: worldNormals[vertex]!,
              uv: uvs
                ? [uvs.values[vertex * 2]!, uvs.values[vertex * 2 + 1]!]
                : [0, 0],
            }
          })
          const [first, second, third] = corners as [Corner, Corner, Corner]
          let normal = first.normal
          if (!normal) {
            const edgeA = second.position.map(
              (value, axis) => value - first.position[axis]!,
            ) as Vec3
            const edgeB = third.position.map(
              (value, axis) => value - first.position[axis]!,
            ) as Vec3
            normal = normalize(cross(edgeA, edgeB))
          }
          const tint = colors
            ? factor.map((value, channel) => {
                if (channel === 3) return value
                const sum = [0, 1, 2].reduce(
                  (total, corner) =>
                    total +
                    colors.values[
                      indices[index + corner]! * colors.components + channel
                    ]!,
                  0,
                )
                return value * toSrgb((sum / 3) * colorScale)
              })
            : factor
          triangles.push({ corners, normal, factor: tint, unlit })
        }
      }
    }
    for (const child of node.children ?? []) visit(child, matrix)
  }

  const scene = glb.json.scenes[glb.json.scene ?? 0]!
  const isRigged = glb.json.meshes.some((mesh) =>
    mesh.name?.startsWith('character-base-'),
  )
  const root = isRigged ? RIGGED_REST_TO_UPRIGHT : identity()
  for (const node of scene.nodes) visit(node, root)
  return { triangles, points, texture }
}

// --- Preview --------------------------------------------------------------

function renderPreview({ triangles, points, texture }: Scene) {
  const size = PREVIEW_SIZE * SUPERSAMPLE
  const worldUp: Vec3 = [0, 1, 0]
  const forward = VIEW_DIRECTION.map((value) => -value) as Vec3
  let right = normalize(cross(forward, worldUp))
  let up = cross(right, forward)

  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (const point of points) {
    for (let axis = 0; axis < 3; axis += 1) {
      min[axis] = Math.min(min[axis]!, point[axis]!)
      max[axis] = Math.max(max[axis]!, point[axis]!)
    }
  }

  // Weapons are long, narrow models: roll the screen plane so their longest
  // axis (the barrel line) sits horizontally, with the top of the model up.
  // `--upright` keeps the model standing (monsters).
  const extent = min.map((value, axis) => max[axis]! - value)
  const longAxis: Vec3 = [0, 0, 0]
  longAxis[extent.indexOf(Math.max(...extent))] = 1
  const angle = process.argv.includes('--upright')
    ? 0
    : Math.atan2(dot(longAxis, up), dot(longAxis, right))
  const rollRight = right.map(
    (value, axis) => value * Math.cos(angle) + up[axis]! * Math.sin(angle),
  ) as Vec3
  const rollUp = up.map(
    (value, axis) => -right[axis]! * Math.sin(angle) + value * Math.cos(angle),
  ) as Vec3
  if (dot(worldUp, rollUp) < 0) {
    right = rollRight.map((value) => -value) as Vec3
    up = rollUp.map((value) => -value) as Vec3
  } else {
    right = rollRight
    up = rollUp
  }

  const center = min.map((value, axis) => (value + max[axis]!) / 2)
  const project = (point: Vec3): Vec3 => {
    const local: Vec3 = [
      point[0] - center[0]!,
      point[1] - center[1]!,
      point[2] - center[2]!,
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
  const texWidth = texture?.width ?? 1
  const texHeight = texture?.height ?? 1
  const texels = texture?.data ?? new Uint8Array([255, 255, 255, 255])

  for (const triangle of triangles) {
    let normal = triangle.normal
    if (dot(normal, VIEW_DIRECTION) < 0) {
      normal = normal.map((value) => -value) as Vec3
    }
    const projected = triangle.corners.map((corner) => project(corner.position))
    const screen = projected.map(([x, y, z]) => [
      (x - midX) * scale + size / 2,
      size / 2 - (y - midY) * scale,
      z,
    ])
    const [[x0, y0, z0], [x1, y1, z1], [x2, y2, z2]] = screen as [
      Vec3,
      Vec3,
      Vec3,
    ]
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
    if (Math.abs(area) < 1e-9) continue
    const light = Math.max(0, dot(normal, LIGHT_DIRECTION))
    const shade = triangle.unlit ? 1 : 0.62 + 0.38 * light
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
        const [c0, c1, c2] = triangle.corners as [Corner, Corner, Corner]
        const u = w0 * c0.uv[0]! + w1 * c1.uv[0]! + w2 * c2.uv[0]!
        const v = w0 * c0.uv[1]! + w1 * c1.uv[1]! + w2 * c2.uv[1]!
        const tx = Math.min(texWidth - 1, Math.max(0, Math.floor(u * texWidth)))
        const ty = Math.min(
          texHeight - 1,
          Math.max(0, Math.floor(v * texHeight)),
        )
        const texel = (ty * texWidth + tx) * 4
        const alpha = (texels[texel + 3]! / 255) * triangle.factor[3]!
        if (alpha <= 0) continue
        depth[index] = z
        color[index * 4] = texels[texel]! * triangle.factor[0]! * shade * alpha
        color[index * 4 + 1] =
          texels[texel + 1]! * triangle.factor[1]! * shade * alpha
        color[index * 4 + 2] =
          texels[texel + 2]! * triangle.factor[2]! * shade * alpha
        color[index * 4 + 3] = 255 * alpha
      }
    }
  }

  const output = new Uint8Array(PREVIEW_SIZE * PREVIEW_SIZE * 4)
  let covered = 0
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
      covered += 1
      output[out] = Math.round(Math.min(255, r / (alpha / 255) / samples))
      output[out + 1] = Math.round(Math.min(255, g / (alpha / 255) / samples))
      output[out + 2] = Math.round(Math.min(255, b / (alpha / 255) / samples))
      output[out + 3] = Math.round(alpha)
    }
  }
  return { png: encodePng(PREVIEW_SIZE, PREVIEW_SIZE, output), covered }
}

// --- Main -----------------------------------------------------------------

const argumentsList = process.argv.slice(2)
const slug = argumentsList[0]
if (!slug || slug.startsWith('--')) {
  console.error(
    'usage: render-weapon-preview.ts <slug> [--glb <path>] [--out <path>] [--texture <png path>]',
  )
  process.exit(1)
}
const option = (name: string) => {
  const index = argumentsList.indexOf(`--${name}`)
  return index === -1 ? null : argumentsList[index + 1]
}

const glbPath = resolve(option('glb') ?? join(MODELS_DIR, `${slug}.glb`))
if (!existsSync(glbPath)) {
  console.error(`render-weapon-preview: missing model ${glbPath}`)
  process.exit(1)
}
const outPath = resolve(option('out') ?? join(PREVIEWS_DIR, `${slug}.png`))
const glb = readGlb(glbPath)
const texture = readTexture(glb, option('texture'))
const scene = collectTriangles(glb, texture)
const { png, covered } = renderPreview(scene)

mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, png)
console.log(
  `render-weapon-preview: ${slug} <- ${glbPath} (${scene.triangles.length} triangles, ` +
    `${texture?.width ?? 0}x${texture?.height ?? 0} atlas) -> ${outPath} ` +
    `(${png.length} bytes, ${covered} opaque pixels, ` +
    `${((covered / (PREVIEW_SIZE * PREVIEW_SIZE)) * 100).toFixed(1)}% covered)`,
)
