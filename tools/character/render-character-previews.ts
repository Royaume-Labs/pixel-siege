#!/usr/bin/env node
// Renders the 256x256 transparent PNG preview of the produced character
// models from their exported `.glb`:
//
//   public/assets/models/character/<slug>.glb
//     -> public/assets/models/character/previews/<slug>.png
//
// The renderer reads the exported GLB (meshes, embedded PNG textures, UVs),
// draws it with a fixed orthographic three-quarter front view, nearest
// neighbour texture sampling and a 2x supersample, and writes a transparent
// 256x256 PNG. Skinned meshes are drawn in their bind pose (the vertex
// positions stored in the GLB).
//
// Usage: node tools/character/render-character-previews.ts [slug...]
// Without argument, every `.glb` directly under the character models folder
// is rendered.

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Accessor, BufferView, GltfNode, Quat } from './glb-common.ts'
import { decodePng, encodePng } from './png.ts'
import type { Image } from './png.ts'

type ReadNode = GltfNode & { scale?: number[] }

/** The parts of the glTF JSON this renderer reads. */
interface GltfJson {
  scene?: number
  scenes: { nodes: number[] }[]
  nodes: ReadNode[]
  meshes: {
    primitives: {
      attributes: {
        POSITION: number
        NORMAL?: number
        TEXCOORD_0?: number
      }
      indices: number
      material?: number
    }[]
  }[]
  materials: {
    pbrMetallicRoughness?: { baseColorTexture?: { index?: number } }
  }[]
  textures: { source: number }[]
  images: { bufferView?: number; mimeType: string }[]
  accessors: (Accessor & { byteOffset?: number })[]
  bufferViews: BufferView[]
}

interface Glb {
  json: GltfJson
  binary: Buffer
}

interface Transform {
  translation: number[]
  rotation: number[]
  scale: number[]
}

interface Triangle {
  points: number[][]
  normals: (number[] | null)[]
  uvs: number[][]
  image: Image | null
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const MODELS_DIR =
  process.env.PREVIEW_MODELS_DIR ??
  join(ROOT, 'public', 'assets', 'models', 'character')
const PREVIEWS_DIR = join(MODELS_DIR, 'previews')
const PREVIEW_SIZE = 256
const PREVIEW_FILL = 0.9
const SUPERSAMPLE = 2
const VIEW_DIRECTION = normalize([0.82, 0.62, -1])
const LIGHT_DIRECTION = normalize([-0.35, 0.85, -0.4])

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

// --- GLB ------------------------------------------------------------------

function parseGlb(buffer: Buffer): Glb {
  if (buffer.readUInt32LE(0) !== 0x46546c67) {
    throw new Error('not a GLB file')
  }
  const jsonLength = buffer.readUInt32LE(12)
  const json = JSON.parse(buffer.toString('utf8', 20, 20 + jsonLength))
  const binStart = 20 + jsonLength
  const binLength = buffer.readUInt32LE(binStart)
  const binary = buffer.subarray(binStart + 8, binStart + 8 + binLength)
  return { json, binary }
}

function readAccessor(glb: Glb, accessorIndex: number) {
  const accessor = glb.json.accessors[accessorIndex]!
  const view = glb.json.bufferViews[accessor.bufferView]!
  const componentSizes: Record<number, number> = {
    5120: 1,
    5121: 1,
    5122: 2,
    5123: 2,
    5125: 4,
    5126: 4,
  }
  const componentCounts: Record<string, number> = {
    SCALAR: 1,
    VEC2: 2,
    VEC3: 3,
    VEC4: 4,
    MAT4: 16,
  }
  const size = componentSizes[accessor.componentType]!
  const components = componentCounts[accessor.type]!
  const stride = view.byteStride ?? size * components
  const base = glb.binary.subarray(view.byteOffset ?? 0)
  const values = new Array<number>(accessor.count * components)
  for (let index = 0; index < accessor.count; index += 1) {
    const start = index * stride + (accessor.byteOffset ?? 0)
    for (let part = 0; part < components; part += 1) {
      const at = start + part * size
      let value
      if (accessor.componentType === 5126) value = base.readFloatLE(at)
      else if (accessor.componentType === 5123) value = base.readUInt16LE(at)
      else if (accessor.componentType === 5125) value = base.readUInt32LE(at)
      else if (accessor.componentType === 5121) value = base.readUInt8(at)
      else if (accessor.componentType === 5122) value = base.readInt16LE(at)
      else value = base.readInt8(at)
      values[index * components + part] = value
    }
  }
  return { components, values }
}

function readImage(glb: Glb, imageIndex: number) {
  const image = glb.json.images[imageIndex]!
  if (image.bufferView === undefined) {
    throw new Error(`image ${imageIndex} is not embedded in the GLB`)
  }
  const view = glb.json.bufferViews[image.bufferView]!
  const data = glb.binary.subarray(
    view.byteOffset ?? 0,
    (view.byteOffset ?? 0) + view.byteLength,
  )
  if (image.mimeType !== 'image/png') {
    throw new Error(`unsupported embedded image type ${image.mimeType}`)
  }
  return decodePng(data)
}

// --- Scene ------------------------------------------------------------------

function nodeTransform(node: ReadNode): Transform | null {
  if (!node.translation && !node.rotation && !node.scale) return null
  return {
    translation: node.translation ?? [0, 0, 0],
    rotation: node.rotation ?? [0, 0, 0, 1],
    scale: node.scale ?? [1, 1, 1],
  }
}

function rotateQuaternion(vector: number[], quaternion: number[]) {
  const [x, y, z, w] = quaternion as Quat
  const [vx, vy, vz] = vector as [number, number, number]
  const ix = w * vx + y * vz - z * vy
  const iy = w * vy + z * vx - x * vz
  const iz = w * vz + x * vy - y * vx
  const iw = -x * vx - y * vy - z * vz
  return [
    ix * w + iw * -x + iy * -z - iz * -y,
    iy * w + iw * -y + iz * -x - ix * -z,
    iz * w + iw * -z + ix * -y - iy * -x,
  ]
}

function applyTransform(point: number[], transform: Transform | null) {
  if (!transform) return point
  const scaled = point.map((value, axis) => value * transform.scale[axis]!)
  const rotated = rotateQuaternion(scaled, transform.rotation)
  return rotated.map((value, axis) => value + transform.translation[axis]!)
}

function collectTriangles(glb: Glb) {
  const { json } = glb
  const triangles: Triangle[] = []
  const textureCache = new Map<number, Image>()

  const visit = (nodeIndex: number, parentTransform: Transform | null) => {
    const node = json.nodes[nodeIndex]!
    const transform = nodeTransform(node) ?? parentTransform
    if (node.mesh !== undefined) {
      const mesh = json.meshes[node.mesh]!
      for (const primitive of mesh.primitives) {
        const positions = readAccessor(glb, primitive.attributes.POSITION)
        const normals = primitive.attributes.NORMAL
          ? readAccessor(glb, primitive.attributes.NORMAL)
          : null
        const uvs = primitive.attributes.TEXCOORD_0
          ? readAccessor(glb, primitive.attributes.TEXCOORD_0)
          : null
        const indices = readAccessor(glb, primitive.indices)
        const material =
          primitive.material !== undefined
            ? json.materials[primitive.material]
            : null
        const textureIndex =
          material?.pbrMetallicRoughness?.baseColorTexture?.index
        let image: Image | null = null
        if (textureIndex !== undefined) {
          if (!textureCache.has(textureIndex)) {
            const texture = json.textures[textureIndex]!
            textureCache.set(textureIndex, readImage(glb, texture.source))
          }
          image = textureCache.get(textureIndex)!
        }
        const point = (vertexIndex: number) =>
          applyTransform(
            [
              positions.values[vertexIndex * positions.components]!,
              positions.values[vertexIndex * positions.components + 1]!,
              positions.values[vertexIndex * positions.components + 2]!,
            ],
            transform,
          )
        const normalAt = (vertexIndex: number) => {
          if (!normals) return null
          return normalize([
            normals.values[vertexIndex * normals.components]!,
            normals.values[vertexIndex * normals.components + 1]!,
            normals.values[vertexIndex * normals.components + 2]!,
          ])
        }
        const uvAt = (vertexIndex: number) => {
          if (!uvs) return [0, 0]
          return [
            uvs.values[vertexIndex * uvs.components]!,
            uvs.values[vertexIndex * uvs.components + 1]!,
          ]
        }
        for (let index = 0; index < indices.values.length; index += 3) {
          const corners = [0, 1, 2].map(
            (corner) => indices.values[index + corner]!,
          )
          triangles.push({
            points: corners.map(point),
            normals: corners.map(normalAt),
            uvs: corners.map(uvAt),
            image,
          })
        }
      }
    }
    for (const child of node.children ?? []) visit(child, transform)
  }

  for (const rootIndex of json.scenes[json.scene ?? 0]!.nodes) {
    visit(rootIndex, null)
  }
  return triangles
}

// --- Preview --------------------------------------------------------------

function renderPreview(triangles: Triangle[]) {
  const size = PREVIEW_SIZE * SUPERSAMPLE
  const forward = VIEW_DIRECTION.map((value) => -value)
  const right = normalize(cross(forward, [0, 1, 0]))
  const up = cross(right, forward)

  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (const triangle of triangles) {
    for (const point of triangle.points) {
      for (let axis = 0; axis < 3; axis += 1) {
        min[axis] = Math.min(min[axis]!, point[axis]!)
        max[axis] = Math.max(max[axis]!, point[axis]!)
      }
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

  const projectedAll = triangles.map((triangle) => triangle.points.map(project))
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const projected of projectedAll) {
    for (const [x, y] of projected) {
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minY = Math.min(minY, y)
      maxY = Math.max(maxY, y)
    }
  }
  const scale = (size * PREVIEW_FILL) / Math.max(maxX - minX, maxY - minY, 1e-6)
  const midX = (minX + maxX) / 2
  const midY = (minY + maxY) / 2

  const color = new Float32Array(size * size * 4)
  const depth = new Float32Array(size * size).fill(Infinity)

  for (
    let triangleIndex = 0;
    triangleIndex < triangles.length;
    triangleIndex += 1
  ) {
    const triangle = triangles[triangleIndex]!
    const screen = projectedAll[triangleIndex]!.map(
      ([x, y, z]): [number, number, number] => [
        (x - midX) * scale + size / 2,
        size / 2 - (y - midY) * scale,
        z,
      ],
    )
    const [[x0, y0, z0], [x1, y1, z1], [x2, y2, z2]] = screen as [
      [number, number, number],
      [number, number, number],
      [number, number, number],
    ]
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
    if (Math.abs(area) < 1e-9) continue
    const [p0, p1, p2] = triangle.points as [number[], number[], number[]]
    const faceNormal = normalize(
      cross(
        [p1[0]! - p0[0]!, p1[1]! - p0[1]!, p1[2]! - p0[2]!],
        [p2[0]! - p0[0]!, p2[1]! - p0[1]!, p2[2]! - p0[2]!],
      ),
    )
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
        const light = Math.max(0, dot(faceNormal, LIGHT_DIRECTION))
        const shade = 0.62 + 0.38 * light
        const [uv0, uv1, uv2] = triangle.uvs as [number[], number[], number[]]
        const u = w0 * uv0[0]! + w1 * uv1[0]! + w2 * uv2[0]!
        const v = w0 * uv0[1]! + w1 * uv1[1]! + w2 * uv2[1]!
        let texel = [128, 128, 128, 255]
        if (triangle.image) {
          const {
            width: texWidth,
            height: texHeight,
            data: texels,
          } = triangle.image
          const tx = Math.min(
            texWidth - 1,
            Math.max(0, Math.floor(u * texWidth)),
          )
          const ty = Math.min(
            texHeight - 1,
            Math.max(0, Math.floor(v * texHeight)),
          )
          const at = (ty * texWidth + tx) * 4
          texel = [
            texels[at]!,
            texels[at + 1]!,
            texels[at + 2]!,
            texels[at + 3]!,
          ]
        }
        const alpha = texel[3]! / 255
        if (alpha <= 0) continue
        depth[index] = z
        color[index * 4] = texel[0]! * shade * alpha
        color[index * 4 + 1] = texel[1]! * shade * alpha
        color[index * 4 + 2] = texel[2]! * shade * alpha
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

function findSlugs() {
  const requested = process.argv.slice(2)
  if (requested.length > 0) return requested
  return readdirSync(MODELS_DIR)
    .filter((name) => name.endsWith('.glb'))
    .map((name) => name.slice(0, -4))
    .sort()
}

const slugs = findSlugs()
if (slugs.length === 0) {
  console.error('render-character-previews: no .glb found in', MODELS_DIR)
  process.exit(1)
}
mkdirSync(PREVIEWS_DIR, { recursive: true })
for (const slug of slugs) {
  const glbPath = join(MODELS_DIR, `${slug}.glb`)
  if (!existsSync(glbPath)) {
    console.error(`missing model: ${glbPath}`)
    process.exit(1)
  }
  const glb = parseGlb(readFileSync(glbPath))
  const triangles = collectTriangles(glb)
  const preview = renderPreview(triangles)
  const previewPath = join(PREVIEWS_DIR, `${slug}.png`)
  writeFileSync(previewPath, preview)
  console.log(
    `render-character-previews: ${slug} -> previews/${slug}.png ` +
      `(${triangles.length} triangles, ${preview.length} bytes)`,
  )
}
