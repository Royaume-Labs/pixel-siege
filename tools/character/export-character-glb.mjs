#!/usr/bin/env node
/**
 * Export a Blockbench character source (`.bbmodel`) to a self-contained `.glb`.
 *
 * The Blockbench project stays the source of truth: geometry, rig bones,
 * textures, UVs and pose animations are read from the `.bbmodel` produced by
 * Blockbench and compiled into a skinned glTF binary ready for `ModelLoader`.
 *
 * Usage:
 *   node tools/character/export-character-glb.mjs <source.bbmodel> <output.glb>
 */

import { readFileSync, writeFileSync } from 'node:fs'

const MODEL_ID = 'character-base'

/**
 * Version of the exported rig contract: bone names, hierarchy and pivots of
 * `character-base`. Bump it only when one of those changes; weapon and
 * equipment assets target this value through `asset.extras.rigVersion`.
 */
const RIG_VERSION = 1

/** Body region of a rig bone. Region meshes let equipment hide or replace parts. */
function regionOfBone(name) {
  if (/^(shoulder_|arm_upper_|arm_lower_)/.test(name)) return 'arms'
  if (/^(hand_|fingers_|f_|thumb_)/.test(name)) return 'hands'
  if (/^(leg_upper_|leg_lower_)/.test(name)) return 'legs'
  if (/^(foot_|toe_)/.test(name)) return 'feet'
  if (name === 'head') return 'head'
  if (/^(root|hips|spine|chest|neck)$/.test(name)) return 'torso'
  return null
}

const REGIONS = ['torso', 'head', 'arms', 'hands', 'legs', 'feet']

const DEG = Math.PI / 180

/** Blockbench keyframe channel -> glTF animation channel target path. */
const GLTF_CHANNEL_PATHS = Object.freeze({
  rotation: 'rotation',
  position: 'translation',
  scale: 'scale',
})

/** Euler degrees in Blockbench bone order (ZYX) to glTF quaternion [x, y, z, w]. */
function eulerDegToQuat([rx, ry, rz]) {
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

/** Column-major 4x4 matrix helpers (translation + quaternion rotation). */
function composeMatrix([tx, ty, tz], q) {
  const [x, y, z, w] = q
  const x2 = x + x
  const y2 = y + y
  const z2 = z + z
  const xx = x * x2
  const xy = x * y2
  const xz = x * z2
  const yy = y * y2
  const yz = y * z2
  const zz = z * z2
  const wx = w * x2
  const wy = w * y2
  const wz = w * z2
  return [
    1 - (yy + zz),
    xy + wz,
    xz - wy,
    0,
    xy - wz,
    1 - (xx + zz),
    yz + wx,
    0,
    xz + wy,
    yz - wx,
    1 - (xx + yy),
    0,
    tx,
    ty,
    tz,
    1,
  ]
}

function multiplyMatrices(a, b) {
  const out = new Array(16).fill(0)
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0
      for (let k = 0; k < 4; k++) sum += a[k * 4 + row] * b[col * 4 + k]
      out[col * 4 + row] = sum
    }
  }
  return out
}

function invertRigid(m) {
  // Rotation part inverted by transpose, translation inverted with it.
  const out = [
    m[0],
    m[4],
    m[8],
    0,
    m[1],
    m[5],
    m[9],
    0,
    m[2],
    m[6],
    m[10],
    0,
    0,
    0,
    0,
    1,
  ]
  const tx = m[12]
  const ty = m[13]
  const tz = m[14]
  out[12] = -(out[0] * tx + out[4] * ty + out[8] * tz)
  out[13] = -(out[1] * tx + out[5] * ty + out[9] * tz)
  out[14] = -(out[2] * tx + out[6] * ty + out[10] * tz)
  return out
}

function normalize(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / len, v[1] / len, v[2] / len]
}

function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
}

function sub(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

/**
 * The four corners of a cube face, ordered [top-left, top-right, bottom-right,
 * bottom-left] as seen from outside the cube, in the Blockbench face axes.
 */
function faceCorners(direction, x0, y0, z0, x1, y1, z1) {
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

/** Rotate a vector by a quaternion. */
function rotateVector(v, [x, y, z, w]) {
  const t = cross([x, y, z], v).map((value) => value * 2)
  const u = cross([x, y, z], t)
  return v.map((value, i) => value + w * t[i] + u[i])
}

const FACE_NORMALS = {
  north: [0, 0, -1],
  south: [0, 0, 1],
  east: [1, 0, 0],
  west: [-1, 0, 0],
  up: [0, 1, 0],
  down: [0, -1, 0],
}

class GlbBuilder {
  constructor() {
    this.chunks = []
    this.byteLength = 0
    this.bufferViews = []
    this.accessors = []
  }

  pushView(bytes, { target, byteStride } = {}) {
    const pad = (4 - (this.byteLength % 4)) % 4
    if (pad > 0) {
      this.chunks.push(Buffer.alloc(pad))
      this.byteLength += pad
    }
    const view = {
      buffer: 0,
      byteOffset: this.byteLength,
      byteLength: bytes.byteLength,
    }
    if (target !== undefined) view.target = target
    if (byteStride !== undefined) view.byteStride = byteStride
    this.chunks.push(bytes)
    this.byteLength += bytes.byteLength
    this.bufferViews.push(view)
    return this.bufferViews.length - 1
  }

  addAccessor(
    data,
    { componentType, type, count, min, max, target, byteStride },
  ) {
    const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength)
    const bufferView = this.pushView(bytes, { target, byteStride })
    const accessor = { bufferView, componentType, count, type }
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

function parseBbmodel(model) {
  const groupsByUuid = new Map(model.groups.map((group) => [group.uuid, group]))
  const cubesByUuid = new Map(
    model.elements
      .filter((el) => el.type !== 'mesh')
      .map((el) => [el.uuid, el]),
  )

  // Walk the outliner to recover parent links and the DFS bone order.
  const parentOf = new Map()
  const order = []
  const visit = (entries, parentUuid) => {
    for (const entry of entries ?? []) {
      const uuid = typeof entry === 'string' ? entry : entry.uuid
      if (groupsByUuid.has(uuid)) {
        parentOf.set(uuid, parentUuid)
        order.push(uuid)
        if (typeof entry !== 'string') visit(entry.children, uuid)
      } else if (typeof entry !== 'string') {
        visit(entry.children, parentUuid)
      }
    }
  }
  visit(model.outliner, null)

  // Cubes keep their owning bone through the outliner nesting.
  const boneOfCube = new Map()
  const assignCubes = (entries, boneUuid) => {
    for (const entry of entries ?? []) {
      const uuid = typeof entry === 'string' ? entry : entry.uuid
      if (groupsByUuid.has(uuid)) {
        if (typeof entry !== 'string') assignCubes(entry.children, uuid)
      } else if (cubesByUuid.has(uuid)) {
        boneOfCube.set(uuid, boneUuid)
      } else if (typeof entry !== 'string') {
        assignCubes(entry.children, boneUuid)
      }
    }
  }
  assignCubes(model.outliner, null)

  return { groupsByUuid, cubesByUuid, parentOf, order, boneOfCube }
}

function buildModel(model) {
  const { groupsByUuid, cubesByUuid, parentOf, order, boneOfCube } =
    parseBbmodel(model)
  const builder = new GlbBuilder()
  const nodes = []
  const boneNodeIndex = new Map()

  const boneIndexOf = (uuid) => boneNodeIndex.get(uuid)
  const boneWorld = new Map()

  // Bone nodes: one per group, parented as in Blockbench, origins in world space.
  for (const uuid of order) {
    const group = groupsByUuid.get(uuid)
    const origin = group.origin ?? [0, 0, 0]
    const parentUuid = parentOf.get(uuid)
    const parentOrigin = parentUuid
      ? (groupsByUuid.get(parentUuid).origin ?? [0, 0, 0])
      : [0, 0, 0]
    const local = [
      origin[0] - parentOrigin[0],
      origin[1] - parentOrigin[1],
      origin[2] - parentOrigin[2],
    ]
    const rotation = eulerDegToQuat(group.rotation ?? [0, 0, 0])
    const hasRotation = (group.rotation ?? [0, 0, 0]).some(
      (v) => Math.abs(v) > 1e-9,
    )
    const node = { name: group.name }
    if (local.some((v) => Math.abs(v) > 1e-9)) node.translation = local
    if (hasRotation) node.rotation = rotation
    nodes.push(node)
    boneNodeIndex.set(uuid, nodes.length - 1)
  }
  for (const uuid of order) {
    const parentUuid = parentOf.get(uuid)
    if (parentUuid) {
      const parentNode = nodes[boneIndexOf(parentUuid)]
      parentNode.children = parentNode.children ?? []
      parentNode.children.push(boneIndexOf(uuid))
    }
  }

  // World matrices for inverse bind matrices.
  const computeWorld = (uuid) => {
    if (boneWorld.has(uuid)) return boneWorld.get(uuid)
    const group = groupsByUuid.get(uuid)
    const origin = group.origin ?? [0, 0, 0]
    const parentUuid = parentOf.get(uuid)
    const parentOrigin = parentUuid
      ? (groupsByUuid.get(parentUuid).origin ?? [0, 0, 0])
      : [0, 0, 0]
    // Blockbench stores bone origins in world space; glTF node translations are
    // relative to the parent bone, so the bind matrix must compose the same
    // local offset as the node above, otherwise child inverse bind matrices
    // double-count every ancestor translation.
    const localOffset = [
      origin[0] - parentOrigin[0],
      origin[1] - parentOrigin[1],
      origin[2] - parentOrigin[2],
    ]
    const rotation = eulerDegToQuat(group.rotation ?? [0, 0, 0])
    const local = composeMatrix(localOffset, rotation)
    const parentWorld = parentUuid ? computeWorld(parentUuid) : null
    const world = parentWorld ? multiplyMatrices(parentWorld, local) : local
    boneWorld.set(uuid, world)
    return world
  }

  const jointUuids = order
  const joints = jointUuids.map((uuid) => boneIndexOf(uuid))
  const ibm = new Float32Array(joints.length * 16)
  jointUuids.forEach((uuid, index) => {
    const inverse = invertRigid(computeWorld(uuid))
    ibm.set(inverse, index * 16)
  })
  const ibmAccessor = builder.addAccessor(ibm, {
    componentType: 5126,
    type: 'MAT4',
    count: joints.length,
  })

  // Material per texture used by at least one face.
  const textures = model.textures ?? []
  const materialByTextureId = new Map()
  const materials = []
  const images = []
  const glbTextures = []
  const samplers = [
    { magFilter: 9728, minFilter: 9728, wrapS: 33071, wrapT: 33071 },
  ]

  const materialForTexture = (textureIndex) => {
    if (materialByTextureId.has(textureIndex))
      return materialByTextureId.get(textureIndex)
    const texture = textures[textureIndex]
    const match = /^data:image\/png;base64,(.+)$/.exec(texture.source ?? '')
    if (!match)
      throw new Error(`Texture "${texture.name}" has no embedded PNG source`)
    const png = Buffer.from(match[1], 'base64')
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
    return materialByTextureId.get(textureIndex)
  }

  // Per-region, per-material geometry.
  const buckets = new Map() // key `${region}|${materialIndex}` -> { region, material, positions... }
  const ensureBucket = (region, materialIndex, material) => {
    const key = `${region}|${materialIndex}`
    if (!buckets.has(key)) {
      buckets.set(key, {
        region,
        material: materialIndex,
        materialName: material,
        faces: [],
      })
    }
    return buckets.get(key)
  }

  for (const cube of cubesByUuid.values()) {
    const boneUuid = boneOfCube.get(cube.uuid)
    if (!boneUuid) continue
    const boneName = groupsByUuid.get(boneUuid).name
    const region = regionOfBone(boneName)
    if (!region) continue
    const jointIndex = joints.indexOf(boneIndexOf(boneUuid))
    const [x0, y0, z0] = cube.from
    const [x1, y1, z1] = cube.to
    const cubeRotation = eulerDegToQuat(cube.rotation ?? [0, 0, 0])
    const pivot = cube.origin ?? [0, 0, 0]
    for (const direction of Object.keys(cube.faces)) {
      const face = cube.faces[direction]
      if (!face || face.enabled === false) continue
      if (face.texture === undefined || face.texture === null) continue
      const texture = textures[face.texture]
      if (!texture) continue
      const materialIndex = materialForTexture(face.texture)
      const bucket = ensureBucket(
        region,
        materialIndex,
        materials[materialIndex],
      )
      const corners = faceCorners(direction, x0, y0, z0, x1, y1, z1)
      const normal = FACE_NORMALS[direction]
      // Validate winding: (TL, BL, BR) cross product must point along the normal.
      const winding = cross(
        sub(corners[3], corners[0]),
        sub(corners[2], corners[0]),
      )
      const dot =
        winding[0] * normal[0] + winding[1] * normal[1] + winding[2] * normal[2]
      if (dot <= 0) throw new Error(`Bad winding on ${cube.name}/${direction}`)
      const uvWidth = texture.uv_width ?? 16
      const uvHeight = texture.uv_height ?? 16
      const uv = face.uv ?? [0, 0, uvWidth, uvHeight]
      const u0 = uv[0] / uvWidth
      const v0 = uv[1] / uvHeight
      const u1 = uv[2] / uvWidth
      const v1 = uv[3] / uvHeight
      const rotation = (face.rotation ?? 0) % 360
      let uvs = [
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
      bucket.faces.push({
        corners: corners.map((corner) =>
          rotateVector(sub(corner, pivot), cubeRotation).map(
            (value, i) => value + pivot[i],
          ),
        ),
        normal: rotateVector(normal, cubeRotation),
        uvs,
        jointIndex,
      })
    }
  }

  // Build the region meshes.
  const meshRenderRoot = nodes.length
  nodes.push({ name: MODEL_ID, children: [] })
  const boneRootNode = boneIndexOf(order[0])
  nodes[meshRenderRoot].children.push(boneRootNode)

  const meshes = []
  for (const region of REGIONS) {
    const regionBuckets = [...buckets.values()].filter(
      (bucket) => bucket.region === region,
    )
    if (regionBuckets.length === 0) continue
    const primitives = []
    for (const bucket of regionBuckets) {
      const vertexCount = bucket.faces.length * 4
      const positions = new Float32Array(vertexCount * 3)
      const normals = new Float32Array(vertexCount * 3)
      const texcoords = new Float32Array(vertexCount * 2)
      const jointsAttr = new Uint16Array(vertexCount * 4)
      const weights = new Float32Array(vertexCount * 4)
      const indices = new Uint16Array(bucket.faces.length * 6)
      let vertex = 0
      let index = 0
      for (const face of bucket.faces) {
        const base = vertex
        for (let i = 0; i < 4; i++) {
          const corner = face.corners[i]
          positions.set(corner, vertex * 3)
          normals.set(normalize(face.normal), vertex * 3)
          texcoords.set(face.uvs[i], vertex * 2)
          jointsAttr.set([face.jointIndex, 0, 0, 0], vertex * 4)
          weights.set([1, 0, 0, 0], vertex * 4)
          vertex++
        }
        // CCW order seen from outside: TL, BL, BR, TR.
        indices.set([base, base + 3, base + 2, base, base + 2, base + 1], index)
        index += 6
      }
      const positionAccessor = builder.addAccessor(positions, {
        componentType: 5126,
        type: 'VEC3',
        count: vertexCount,
        min: [
          Math.min(...positions.filter((_, i) => i % 3 === 0)),
          Math.min(...positions.filter((_, i) => i % 3 === 1)),
          Math.min(...positions.filter((_, i) => i % 3 === 2)),
        ],
        max: [
          Math.max(...positions.filter((_, i) => i % 3 === 0)),
          Math.max(...positions.filter((_, i) => i % 3 === 1)),
          Math.max(...positions.filter((_, i) => i % 3 === 2)),
        ],
        target: 34962,
      })
      const normalAccessor = builder.addAccessor(normals, {
        componentType: 5126,
        type: 'VEC3',
        count: vertexCount,
        target: 34962,
      })
      const uvAccessor = builder.addAccessor(texcoords, {
        componentType: 5126,
        type: 'VEC2',
        count: vertexCount,
        target: 34962,
      })
      const jointAccessor = builder.addAccessor(jointsAttr, {
        componentType: 5123,
        type: 'VEC4',
        count: vertexCount,
        target: 34962,
      })
      const weightAccessor = builder.addAccessor(weights, {
        componentType: 5126,
        type: 'VEC4',
        count: vertexCount,
        target: 34962,
      })
      const indexAccessor = builder.addAccessor(indices, {
        componentType: 5123,
        type: 'SCALAR',
        count: indices.length,
        min: [0],
        max: [vertexCount - 1],
        target: 34963,
      })
      primitives.push({
        attributes: {
          POSITION: positionAccessor,
          NORMAL: normalAccessor,
          TEXCOORD_0: uvAccessor,
          JOINTS_0: jointAccessor,
          WEIGHTS_0: weightAccessor,
        },
        indices: indexAccessor,
        material: bucket.material,
      })
    }
    meshes.push({ name: `${MODEL_ID}-${region}`, primitives })
    const meshNodeIndex = nodes.length
    nodes.push({
      name: `${MODEL_ID}-${region}`,
      mesh: meshes.length - 1,
      skin: 0,
    })
    nodes[meshRenderRoot].children.push(meshNodeIndex)
  }

  const skins = [
    {
      name: MODEL_ID,
      joints,
      skeleton: boneRootNode,
      inverseBindMatrices: ibmAccessor,
    },
  ]

  // Animations: every clip of the `.bbmodel` (hand poses, section 16 of the
  // character catalogue and gestures), all keyed on the same rig.
  const animations = []
  const boneUuidByName = new Map(
    model.groups.map((group) => [group.name, group.uuid]),
  )
  for (const animation of model.animations ?? []) {
    const channels = []
    const samplersList = []
    const length = animation.length ?? 0.1
    for (const animator of Object.values(animation.animators ?? {})) {
      const keyframes = animator.keyframes ?? []
      if (keyframes.length === 0) continue
      const boneUuid = boneUuidByName.get(animator.name)
      if (!boneUuid) continue
      const nodeIndex = boneIndexOf(boneUuid)
      const channelsByType = new Map()
      for (const keyframe of keyframes) {
        if (!channelsByType.has(keyframe.channel))
          channelsByType.set(keyframe.channel, [])
        channelsByType.get(keyframe.channel).push(keyframe)
      }
      for (const [channel, list] of channelsByType) {
        const sorted = [...list].sort((a, b) => a.time - b.time)
        const times = []
        let outputs = []
        for (const keyframe of sorted) {
          const points = keyframe.data_points ?? []
          const point = points[0] ?? { x: 0, y: 0, z: 0 }
          const x = Number(point.x ?? 0)
          const y = Number(point.y ?? 0)
          const z = Number(point.z ?? 0)
          if (channel === 'rotation') {
            const quaternion = eulerDegToQuat([x, y, z])
            if (outputs.length === 0) {
              times.push(keyframe.time)
              outputs = outputs.concat(quaternion)
            } else {
              times.push(keyframe.time)
              outputs = outputs.concat(quaternion)
            }
          } else if (channel === 'position') {
            // Position keyframes are offsets from the rest pose of the bone;
            // glTF translation channels are absolute local translations.
            const rest = nodes[nodeIndex].translation ?? [0, 0, 0]
            times.push(keyframe.time)
            outputs = outputs.concat([rest[0] + x, rest[1] + y, rest[2] + z])
          } else if (channel === 'scale') {
            times.push(keyframe.time)
            outputs = outputs.concat([x, y, z])
          }
        }
        if (times.length === 0) continue
        // Repeat the pose at the clip length so Three.js keeps the pose while playing.
        if (times[times.length - 1] < length) {
          const stride = channel === 'rotation' ? 4 : 3
          times.push(length)
          outputs = outputs.concat(outputs.slice(-stride))
        }
        const timeAccessor = builder.addAccessor(new Float32Array(times), {
          componentType: 5126,
          type: 'SCALAR',
          count: times.length,
          min: [Math.min(...times)],
          max: [Math.max(...times)],
        })
        const outputAccessor = builder.addAccessor(new Float32Array(outputs), {
          componentType: 5126,
          type: channel === 'rotation' ? 'VEC4' : 'VEC3',
          count: outputs.length / (channel === 'rotation' ? 4 : 3),
        })
        samplersList.push({
          input: timeAccessor,
          output: outputAccessor,
          interpolation: 'LINEAR',
        })
        channels.push({
          sampler: samplersList.length - 1,
          target: { node: nodeIndex, path: GLTF_CHANNEL_PATHS[channel] },
        })
      }
    }
    if (channels.length > 0) {
      animations.push({
        name: animation.name,
        channels,
        samplers: samplersList,
      })
    }
  }

  const binary = builder.toBuffer()
  const gltf = {
    asset: {
      version: '2.0',
      generator: 'pixel-siege character pipeline (Blockbench .bbmodel)',
      extras: { rigVersion: RIG_VERSION },
    },
    scene: 0,
    scenes: [
      {
        name: MODEL_ID,
        nodes: [meshRenderRoot],
        extras: { rigVersion: RIG_VERSION },
      },
    ],
    nodes,
    meshes,
    skins,
    materials,
    textures: glbTextures,
    images,
    samplers,
    accessors: builder.accessors,
    bufferViews: builder.bufferViews,
    buffers: [{ byteLength: binary.byteLength }],
  }
  if (animations.length > 0) gltf.animations = animations
  return { gltf, binary }
}

function packGlb(gltf, binary) {
  let json = Buffer.from(JSON.stringify(gltf), 'utf8')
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

function main() {
  const [, , sourcePath, outputPath] = process.argv
  if (!sourcePath || !outputPath) {
    console.error(
      'Usage: node tools/character/export-character-glb.mjs <source.bbmodel> <output.glb>',
    )
    process.exit(1)
  }
  const model = JSON.parse(readFileSync(sourcePath, 'utf8'))
  const { gltf, binary } = buildModel(model)
  const glb = packGlb(gltf, binary)
  writeFileSync(outputPath, glb)
  const primitives = gltf.meshes.reduce(
    (sum, mesh) => sum + mesh.primitives.length,
    0,
  )
  const triangles = gltf.meshes.reduce(
    (sum, mesh) =>
      sum +
      mesh.primitives.reduce(
        (pSum, primitive) => pSum + gltf.accessors[primitive.indices].count / 3,
        0,
      ),
    0,
  )
  console.log(
    JSON.stringify(
      {
        output: outputPath,
        rigVersion: RIG_VERSION,
        bytes: glb.byteLength,
        nodes: gltf.nodes.length,
        bones: gltf.skins[0].joints.length,
        regions: gltf.meshes.map((mesh) => mesh.name),
        primitives,
        triangles,
        materials: gltf.materials.map((material) => material.name),
        images: gltf.images.length,
        animations: (gltf.animations ?? []).map((animation) => animation.name),
      },
      null,
      2,
    ),
  )
}

main()
