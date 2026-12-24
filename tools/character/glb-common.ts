/**
 * Shared helpers of the character GLB exporters (`export-character-glb.ts`
 * for the skinned base and `export-equipment-glb.ts` for the static
 * equipment assets). They turn Blockbench `.bbmodel` data (cubes, face UVs,
 * embedded PNG textures) into binary glTF chunks.
 */

export type Vec2 = [number, number]
export type Vec3 = [number, number, number]
export type Quat = [number, number, number, number]
export type FaceDirection = 'north' | 'south' | 'east' | 'west' | 'up' | 'down'

/** A face of a `.bbmodel` cube. */
export interface BbFace {
  uv?: number[]
  rotation?: number
  texture?: number | null
}

/** A texture embedded in a `.bbmodel`. */
export interface BbTexture {
  name: string
  source?: string
  uv_width?: number
  uv_height?: number
}

export interface BbCube {
  uuid: string
  name: string
  type?: string
  from: Vec3
  to: Vec3
  origin?: Vec3
  rotation?: Vec3
  faces: Record<string, (BbFace & { enabled?: boolean }) | undefined>
}

export interface BbGroup {
  uuid: string
  name: string
  origin?: Vec3
  rotation?: Vec3
}

/** The JSON chunk of the exported `.glb` files. */
export interface GltfDocument {
  asset: {
    version: string
    generator: string
    extras: Record<string, unknown>
  }
  scene: number
  scenes: {
    name: string
    nodes: number[]
    extras: Record<string, unknown>
  }[]
  nodes: GltfNode[]
  meshes: GltfMesh[]
  skins?: { joints: number[] }[]
  materials: { name: string }[]
  textures: object[]
  images: object[]
  samplers: object[]
  accessors: Accessor[]
  bufferViews: BufferView[]
  buffers: { byteLength: number }[]
  animations?: GltfAnimation[]
}

/** An outliner node: a cube uuid, or a group with its children. */
export type BbOutlinerEntry =
  string | { uuid: string; children?: BbOutlinerEntry[] }

export interface BbKeyframe {
  channel: string
  time: number
  data_points?: Partial<Record<'x' | 'y' | 'z', number | string>>[]
}

export interface BbAnimator {
  name: string
  type?: string
  keyframes?: BbKeyframe[]
}

export interface BbAnimation {
  name: string
  length?: number
  animators?: Record<string, BbAnimator>
}

/** The parts of a `.bbmodel` the character tools read. */
export interface BbModel {
  name?: string
  model_identifier?: string
  groups: BbGroup[]
  elements: BbCube[]
  outliner: BbOutlinerEntry[]
  textures?: BbTexture[]
  animations?: BbAnimation[]
}

export interface GltfNode {
  name: string
  translation?: number[]
  rotation?: Quat
  children?: number[]
  mesh?: number
  skin?: number
  extras?: Record<string, unknown>
}

export interface GltfPrimitive {
  attributes: Record<string, number>
  indices: number
  material: number
}

export interface GltfMesh {
  name: string
  primitives: GltfPrimitive[]
}

export interface GltfAnimation {
  name: string
  channels: {
    sampler: number
    target: { node: number; path: string | undefined }
  }[]
  samplers: { input: number; output: number; interpolation: string }[]
}

const DEG = Math.PI / 180

/** Quaternion `[x, y, z, w]` of Blockbench Euler angles in degrees. */
export function eulerDegToQuat([rx, ry, rz]: ArrayLike<number> &
  Iterable<number>): Quat {
  const cx = Math.cos(rx * DEG * 0.5)
  const sx = Math.sin(rx * DEG * 0.5)
  const cy = Math.cos(ry * DEG * 0.5)
  const sy = Math.sin(ry * DEG * 0.5)
  const cz = Math.cos(rz * DEG * 0.5)
  const sz = Math.sin(rz * DEG * 0.5)
  // q = qz * qy * qx (ZYX order: roll around Z first, then Y, then X)
  const w = cz * cy * cx + sz * sy * sx
  const x = cz * cy * sx - sz * sy * cx
  const y = cz * sy * cx + sz * cy * sx
  const z = sz * cy * cx - cz * sy * sx
  return [x, y, z, w]
}

export function normalize(v: ArrayLike<number>): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / len, v[1] / len, v[2] / len]
}

export function cross(a: ArrayLike<number>, b: ArrayLike<number>): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
}

export function sub(a: ArrayLike<number>, b: ArrayLike<number>): Vec3 {
  return [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!]
}

export const FACE_NORMALS: Record<FaceDirection, Vec3> = {
  north: [0, 0, -1],
  south: [0, 0, 1],
  east: [1, 0, 0],
  west: [-1, 0, 0],
  up: [0, 1, 0],
  down: [0, -1, 0],
}

/**
 * The four corners of a cube face, ordered [top-left, top-right, bottom-right,
 * bottom-left] as seen from outside the cube, in the Blockbench face axes.
 */
export function faceCorners(
  direction: string,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
): [Vec3, Vec3, Vec3, Vec3] {
  switch (direction) {
    case 'north': // -Z, viewer's left is +X
      return [
        [x1, y1, z0],
        [x0, y1, z0],
        [x0, y0, z0],
        [x1, y0, z0],
      ]
    case 'south': // +Z, viewer's left is -X
      return [
        [x0, y1, z1],
        [x1, y1, z1],
        [x1, y0, z1],
        [x0, y0, z1],
      ]
    case 'east': // +X, viewer's left is +Z
      return [
        [x1, y1, z1],
        [x1, y1, z0],
        [x1, y0, z0],
        [x1, y0, z1],
      ]
    case 'west': // -X, viewer's left is -Z
      return [
        [x0, y1, z0],
        [x0, y1, z1],
        [x0, y0, z1],
        [x0, y0, z0],
      ]
    case 'up': // +Y, viewer above with -Z at the top
      return [
        [x0, y1, z0],
        [x1, y1, z0],
        [x1, y1, z1],
        [x0, y1, z1],
      ]
    case 'down': // -Y, viewer below with -Z at the top
      return [
        [x1, y0, z0],
        [x0, y0, z0],
        [x0, y0, z1],
        [x1, y0, z1],
      ]
    default:
      throw new Error(`Unknown face direction "${direction}"`)
  }
}

/**
 * Normalised `[u, v]` of the four face corners (same order as `faceCorners`)
 * from the explicit Blockbench UV rectangle of a face, rotated by the face
 * rotation in clockwise 90 degree steps.
 */
export function faceUvQuad(
  face: BbFace,
  texture: Pick<BbTexture, 'uv_width' | 'uv_height'>,
): Vec2[] {
  const uvWidth = texture.uv_width ?? 16
  const uvHeight = texture.uv_height ?? 16
  const uv = face.uv ?? [0, 0, uvWidth, uvHeight]
  const u0 = uv[0] / uvWidth
  const v0 = uv[1] / uvHeight
  const u1 = uv[2] / uvWidth
  const v1 = uv[3] / uvHeight
  const rotation = (face.rotation ?? 0) % 360
  let uvs: [Vec2, Vec2, Vec2, Vec2] = [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ]
  // Rotate the UV assignment in 90 degree steps, clockwise as in Blockbench.
  const steps = rotation / 90
  if (steps) {
    for (let i = 0; i < steps; i++) uvs = [uvs[1], uvs[2], uvs[3], uvs[0]]
  }
  return uvs
}

export interface BufferView {
  buffer: number
  byteOffset: number
  byteLength: number
  target?: number
  byteStride?: number
}

export interface ViewOptions {
  target?: number
  byteStride?: number
}

export interface AccessorOptions extends ViewOptions {
  componentType: number
  type: string
  count: number
  min?: number[]
  max?: number[]
}

export interface Accessor {
  bufferView: number
  componentType: number
  count: number
  type: string
  min?: number[]
  max?: number[]
}

export class GlbBuilder {
  declare chunks: Buffer[]
  declare byteLength: number
  declare bufferViews: BufferView[]
  declare accessors: Accessor[]

  constructor() {
    this.chunks = []
    this.byteLength = 0
    this.bufferViews = []
    this.accessors = []
  }

  pushView(bytes: Uint8Array, { target, byteStride }: ViewOptions = {}) {
    const pad = (4 - (this.byteLength % 4)) % 4
    if (pad > 0) {
      this.chunks.push(Buffer.alloc(pad))
      this.byteLength += pad
    }
    const view: BufferView = {
      buffer: 0,
      byteOffset: this.byteLength,
      byteLength: bytes.byteLength,
    }
    if (target !== undefined) view.target = target
    if (byteStride !== undefined) view.byteStride = byteStride
    // Only `Buffer.concat` reads the chunks, which takes any byte array.
    this.chunks.push(bytes as Buffer)
    this.byteLength += bytes.byteLength
    this.bufferViews.push(view)
    return this.bufferViews.length - 1
  }

  addAccessor(
    data: NodeJS.TypedArray,
    {
      componentType,
      type,
      count,
      min,
      max,
      target,
      byteStride,
    }: AccessorOptions,
  ) {
    const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength)
    const bufferView = this.pushView(bytes, { target, byteStride })
    const accessor: Accessor = { bufferView, componentType, count, type }
    if (min) accessor.min = min
    if (max) accessor.max = max
    this.accessors.push(accessor)
    return this.accessors.length - 1
  }

  toBuffer() {
    const data = Buffer.concat(this.chunks)
    const pad = (4 - (data.byteLength % 4)) % 4
    return pad > 0 ? Buffer.concat([data, Buffer.alloc(pad)]) : data
  }
}

/**
 * Pixel-art texture pipeline shared by every character asset: one material
 * per embedded `.bbmodel` texture, PNG bitmap embedded in the GLB, nearest
 * neighbour filtering and clamp-to-edge wrapping.
 */
export function createTextureMaterials(
  builder: GlbBuilder,
  textures: BbTexture[],
) {
  const materialByTextureId = new Map<number, number>()
  const materials: { name: string; pbrMetallicRoughness: object }[] = []
  const images: { bufferView: number; mimeType: string; name: string }[] = []
  const glbTextures: { sampler: number; source: number; name: string }[] = []
  const samplers = [
    { magFilter: 9728, minFilter: 9728, wrapS: 33071, wrapT: 33071 },
  ]

  const materialForTexture = (textureIndex: number): number => {
    if (materialByTextureId.has(textureIndex))
      return materialByTextureId.get(textureIndex)!
    const texture = textures[textureIndex]!
    const match = /^data:image\/png;base64,(.+)$/.exec(texture.source ?? '')
    if (!match)
      throw new Error(`Texture "${texture.name}" has no embedded PNG source`)
    const png = Buffer.from(match[1]!, 'base64')
    const imageView = builder.pushView(png)
    images.push({
      bufferView: imageView,
      mimeType: 'image/png',
      name: texture.name,
    })
    glbTextures.push({
      sampler: 0,
      source: images.length - 1,
      name: texture.name,
    })
    const material = {
      name: texture.name,
      pbrMetallicRoughness: {
        baseColorTexture: { index: glbTextures.length - 1 },
        metallicFactor: 0,
        roughnessFactor: 0.9,
      },
    }
    materials.push(material)
    materialByTextureId.set(textureIndex, materials.length - 1)
    return materialByTextureId.get(textureIndex)!
  }

  return {
    materials,
    images,
    glbTextures,
    samplers,
    materialForTexture,
  }
}

export function packGlb(gltf: object, binary: Buffer) {
  let json: Buffer = Buffer.from(JSON.stringify(gltf), 'utf8')
  const jsonPad = (4 - (json.byteLength % 4)) % 4
  if (jsonPad > 0) json = Buffer.concat([json, Buffer.alloc(jsonPad, 0x20)])
  const totalLength = 12 + 8 + json.byteLength + 8 + binary.byteLength
  const header = Buffer.alloc(12)
  header.writeUInt32LE(0x46546c67, 0) // 'glTF'
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(totalLength, 8)
  const jsonHeader = Buffer.alloc(8)
  jsonHeader.writeUInt32LE(json.byteLength, 0)
  jsonHeader.writeUInt32LE(0x4e4f534a, 4) // 'JSON'
  const binHeader = Buffer.alloc(8)
  binHeader.writeUInt32LE(binary.byteLength, 0)
  binHeader.writeUInt32LE(0x004e4942, 4) // 'BIN\0'
  return Buffer.concat([header, jsonHeader, json, binHeader, binary])
}
