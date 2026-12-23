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
// Usage: node tools/character/render-character-previews.mjs [slug...]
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
import { deflateSync, inflateSync } from 'node:zlib'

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

function normalize(vector) {
  const length = Math.hypot(...vector) || 1
  return vector.map((value) => value / length)
}

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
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

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function paeth(a, b, c) {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  if (pa <= pb && pa <= pc) return a
  if (pb <= pc) return b
  return c
}

function decodePng(buffer) {
  let offset = 8
  let width = 0
  let height = 0
  let colorType = 6
  let bitDepth = 8
  let palette = null
  let transparency = null
  const idat = []

  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.toString('ascii', offset + 4, offset + 8)
    const data = buffer.subarray(offset + 8, offset + 8 + length)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      bitDepth = data[8]
      colorType = data[9]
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

  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType]
  const stride = width * channels
  const raw = inflateSync(Buffer.concat(idat))
  const pixels = new Uint8Array(stride * height)

  for (let row = 0; row < height; row += 1) {
    const filter = raw[row * (stride + 1)]
    const source = row * (stride + 1) + 1
    const target = row * stride
    for (let index = 0; index < stride; index += 1) {
      const left = index >= channels ? pixels[target + index - channels] : 0
      const up = row > 0 ? pixels[target - stride + index] : 0
      const upLeft =
        row > 0 && index >= channels
          ? pixels[target - stride + index - channels]
          : 0
      const value = raw[source + index]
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
      const grey = pixels[index]
      rgba.set([grey, grey, grey, 255], index * 4)
    } else if (colorType === 4) {
      const grey = pixels[index * 2]
      rgba.set([grey, grey, grey, pixels[index * 2 + 1]], index * 4)
    } else if (colorType === 3) {
      const entry = pixels[index]
      rgba.set(
        [
          palette[entry * 3],
          palette[entry * 3 + 1],
          palette[entry * 3 + 2],
          transparency && entry < transparency.length
            ? transparency[entry]
            : 255,
        ],
        index * 4,
      )
    }
  }
  return { width, height, data: rgba }
}

function encodePng(width, height, rgba) {
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let row = 0; row < height; row += 1) {
    raw[row * (stride + 1)] = 0
    Buffer.from(rgba.buffer, rgba.byteOffset + row * stride, stride).copy(
      raw,
      row * (stride + 1) + 1,
    )
  }
  const chunk = (type, data) => {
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

function parseGlb(buffer) {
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

function readAccessor(glb, accessorIndex) {
  const accessor = glb.json.accessors[accessorIndex]
  const view = glb.json.bufferViews[accessor.bufferView]
  const componentSizes = {
    5120: 1,
    5121: 1,
    5122: 2,
    5123: 2,
    5125: 4,
    5126: 4,
  }
  const componentCounts = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }
  const size = componentSizes[accessor.componentType]
  const components = componentCounts[accessor.type]
  const stride = view.byteStride ?? size * components
  const base = glb.binary.subarray(view.byteOffset ?? 0)
  const values = new Array(accessor.count * components)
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

function readImage(glb, imageIndex) {
  const image = glb.json.images[imageIndex]
  if (image.bufferView === undefined) {
    throw new Error(`image ${imageIndex} is not embedded in the GLB`)
  }
  const view = glb.json.bufferViews[image.bufferView]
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

function nodeTransform(node) {
  if (!node.translation && !node.rotation && !node.scale) return null
  return {
    translation: node.translation ?? [0, 0, 0],
    rotation: node.rotation ?? [0, 0, 0, 1],
    scale: node.scale ?? [1, 1, 1],
  }
}

function rotateQuaternion(vector, quaternion) {
  const [x, y, z, w] = quaternion
  const [vx, vy, vz] = vector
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

function applyTransform(point, transform) {
  if (!transform) return point
  const scaled = point.map((value, axis) => value * transform.scale[axis])
  const rotated = rotateQuaternion(scaled, transform.rotation)
  return rotated.map((value, axis) => value + transform.translation[axis])
}

function collectTriangles(glb) {
  const { json } = glb
  const triangles = []
  const textureCache = new Map()

  const visit = (nodeIndex, parentTransform) => {
    const node = json.nodes[nodeIndex]
    const transform = nodeTransform(node) ?? parentTransform
    if (node.mesh !== undefined) {
      const mesh = json.meshes[node.mesh]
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
        let image = null
        if (textureIndex !== undefined) {
          if (!textureCache.has(textureIndex)) {
            const texture = json.textures[textureIndex]
            textureCache.set(textureIndex, readImage(glb, texture.source))
          }
          image = textureCache.get(textureIndex)
        }
        const point = (vertexIndex) =>
          applyTransform(
            [
              positions.values[vertexIndex * positions.components],
              positions.values[vertexIndex * positions.components + 1],
              positions.values[vertexIndex * positions.components + 2],
            ],
            transform,
          )
        const normalAt = (vertexIndex) => {
          if (!normals) return null
          return normalize([
            normals.values[vertexIndex * normals.components],
            normals.values[vertexIndex * normals.components + 1],
            normals.values[vertexIndex * normals.components + 2],
          ])
        }
        const uvAt = (vertexIndex) => {
          if (!uvs) return [0, 0]
          return [
            uvs.values[vertexIndex * uvs.components],
            uvs.values[vertexIndex * uvs.components + 1],
          ]
        }
        for (let index = 0; index < indices.values.length; index += 3) {
          const corners = [0, 1, 2].map(
            (corner) => indices.values[index + corner],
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

  for (const rootIndex of json.scenes[json.scene ?? 0].nodes) {
    visit(rootIndex, null)
  }
  return triangles
}

// --- Preview --------------------------------------------------------------

function renderPreview(triangles) {
  const size = PREVIEW_SIZE * SUPERSAMPLE
  const forward = VIEW_DIRECTION.map((value) => -value)
  const right = normalize(cross(forward, [0, 1, 0]))
  const up = cross(right, forward)

  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (const triangle of triangles) {
    for (const point of triangle.points) {
      for (let axis = 0; axis < 3; axis += 1) {
        min[axis] = Math.min(min[axis], point[axis])
        max[axis] = Math.max(max[axis], point[axis])
      }
    }
  }
  const center = min.map((value, axis) => (value + max[axis]) / 2)
  const project = (point) => {
    const local = [
      point[0] - center[0],
      point[1] - center[1],
      point[2] - center[2],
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
    const triangle = triangles[triangleIndex]
    const screen = projectedAll[triangleIndex].map(([x, y, z]) => [
      (x - midX) * scale + size / 2,
      size / 2 - (y - midY) * scale,
      z,
    ])
    const [[x0, y0, z0], [x1, y1, z1], [x2, y2, z2]] = screen
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
    if (Math.abs(area) < 1e-9) continue
    const faceNormal = normalize(
      cross(
        [
          triangle.points[1][0] - triangle.points[0][0],
          triangle.points[1][1] - triangle.points[0][1],
          triangle.points[1][2] - triangle.points[0][2],
        ],
        [
          triangle.points[2][0] - triangle.points[0][0],
          triangle.points[2][1] - triangle.points[0][1],
          triangle.points[2][2] - triangle.points[0][2],
        ],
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
        if (z >= depth[index]) continue
        const light = Math.max(0, dot(faceNormal, LIGHT_DIRECTION))
        const shade = 0.62 + 0.38 * light
        const u =
          w0 * triangle.uvs[0][0] +
          w1 * triangle.uvs[1][0] +
          w2 * triangle.uvs[2][0]
        const v =
          w0 * triangle.uvs[0][1] +
          w1 * triangle.uvs[1][1] +
          w2 * triangle.uvs[2][1]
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
          texel = [texels[at], texels[at + 1], texels[at + 2], texels[at + 3]]
        }
        const alpha = texel[3] / 255
        if (alpha <= 0) continue
        depth[index] = z
        color[index * 4] = texel[0] * shade * alpha
        color[index * 4 + 1] = texel[1] * shade * alpha
        color[index * 4 + 2] = texel[2] * shade * alpha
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
          r += color[index]
          g += color[index + 1]
          b += color[index + 2]
          a += color[index + 3]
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
