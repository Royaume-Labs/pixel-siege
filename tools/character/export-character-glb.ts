#!/usr/bin/env node
/**
 * Export a Blockbench character source (`.bbmodel`) to a self-contained `.glb`.
 *
 * The Blockbench project stays the source of truth: geometry, rig bones,
 * textures, UVs and pose animations are read from the `.bbmodel` produced by
 * Blockbench and compiled into a skinned glTF binary ready for `ModelLoader`.
 *
 * Usage:
 *   node tools/character/export-character-glb.ts <source.bbmodel> <output.glb>
 */

import { readFileSync, writeFileSync } from 'node:fs'
import {
  FACE_NORMALS,
  GlbBuilder,
  cross,
  createTextureMaterials,
  faceCorners,
  faceUvQuad,
  normalize,
  packGlb,
  sub,
  eulerDegToQuat,
} from './glb-common.ts'
import type {
  BbKeyframe,
  BbModel,
  BbOutlinerEntry,
  GltfAnimation,
  GltfDocument,
  GltfMesh,
  GltfNode,
  Quat,
  Vec2,
  Vec3,
  FaceDirection,
} from './glb-common.ts'

interface SkinnedFace {
  corners: number[][]
  normal: number[]
  uvs: Vec2[]
  jointIndex: number
}

interface Bucket {
  region: string
  material: number
  materialName: object
  faces: SkinnedFace[]
}

const MODEL_ID = 'character-base'

/**
 * Version of the exported rig contract: bone names, hierarchy and pivots of
 * `character-base`. Bump it only when one of those changes; weapon and
 * equipment assets target this value through `asset.extras.rigVersion`.
 */
const RIG_VERSION = 1

/** Body region of a rig bone. Region meshes let equipment hide or replace parts. */
function regionOfBone(name: string) {
  if (/^(shoulder_|arm_upper_|arm_lower_)/.test(name)) return 'arms'
  if (/^(hand_|fingers_|f_|thumb_)/.test(name)) return 'hands'
  if (/^(leg_upper_|leg_lower_)/.test(name)) return 'legs'
  if (/^(foot_|toe_)/.test(name)) return 'feet'
  if (name === 'head') return 'head'
  if (/^(root|hips|spine|chest|neck)$/.test(name)) return 'torso'
  return null
}

const REGIONS = ['torso', 'head', 'arms', 'hands', 'legs', 'feet']

/** Blockbench keyframe channel -> glTF animation channel target path. */
const GLTF_CHANNEL_PATHS: Readonly<Record<string, string>> = Object.freeze({
  rotation: 'rotation',
  position: 'translation',
  scale: 'scale',
})

/** Euler degrees in Blockbench bone order (ZYX) to glTF quaternion [x, y, z, w]. */
/** Column-major 4x4 matrix helpers (translation + quaternion rotation). */
function composeMatrix([tx, ty, tz]: Vec3, q: Quat) {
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

function multiplyMatrices(a: number[], b: number[]) {
  const out = new Array<number>(16).fill(0)
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0
      for (let k = 0; k < 4; k++) sum += a[k * 4 + row] * b[col * 4 + k]
      out[col * 4 + row] = sum
    }
  }
  return out
}

function invertRigid(m: number[]) {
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

/** Rotate a vector by a quaternion. */
function rotateVector(v: number[], [x, y, z, w]: Quat) {
  const t = cross([x, y, z], v).map((value) => value * 2)
  const u = cross([x, y, z], t)
  return v.map((value, i) => value + w * t[i] + u[i])
}

function parseBbmodel(model: BbModel) {
  const groupsByUuid = new Map(model.groups.map((group) => [group.uuid, group]))
  const cubesByUuid = new Map(
    model.elements
      .filter((el) => el.type !== 'mesh')
      .map((el) => [el.uuid, el]),
  )

  // Walk the outliner to recover parent links and the DFS bone order.
  const parentOf = new Map<string, string | null>()
  const order: string[] = []
  const visit = (
    entries: BbOutlinerEntry[] | undefined,
    parentUuid: string | null,
  ) => {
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
  const boneOfCube = new Map<string, string | null>()
  const assignCubes = (
    entries: BbOutlinerEntry[] | undefined,
    boneUuid: string | null,
  ) => {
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

function buildModel(model: BbModel) {
  const { groupsByUuid, cubesByUuid, parentOf, order, boneOfCube } =
    parseBbmodel(model)
  const builder = new GlbBuilder()
  const nodes: GltfNode[] = []
  const boneNodeIndex = new Map<string, number>()

  const boneIndexOf = (uuid: string) => boneNodeIndex.get(uuid)!
  const boneWorld = new Map<string, number[]>()

  // Bone nodes: one per group, parented as in Blockbench, origins in world space.
  for (const uuid of order) {
    const group = groupsByUuid.get(uuid)!
    const origin = group.origin ?? [0, 0, 0]
    const parentUuid = parentOf.get(uuid)
    const parentOrigin = parentUuid
      ? (groupsByUuid.get(parentUuid)!.origin ?? [0, 0, 0])
      : [0, 0, 0]
    const local = [
      origin[0] - parentOrigin[0]!,
      origin[1] - parentOrigin[1]!,
      origin[2] - parentOrigin[2]!,
    ]
    const rotation = eulerDegToQuat(group.rotation ?? [0, 0, 0])
    const hasRotation = (group.rotation ?? [0, 0, 0]).some(
      (v) => Math.abs(v) > 1e-9,
    )
    const node: GltfNode = { name: group.name }
    if (local.some((v) => Math.abs(v) > 1e-9)) node.translation = local
    if (hasRotation) node.rotation = rotation
    nodes.push(node)
    boneNodeIndex.set(uuid, nodes.length - 1)
  }
  for (const uuid of order) {
    const parentUuid = parentOf.get(uuid)
    if (parentUuid) {
      const parentNode = nodes[boneIndexOf(parentUuid)]!
      parentNode.children = parentNode.children ?? []
      parentNode.children.push(boneIndexOf(uuid))
    }
  }

  // World matrices for inverse bind matrices.
  const computeWorld = (uuid: string): number[] => {
    if (boneWorld.has(uuid)) return boneWorld.get(uuid)!
    const group = groupsByUuid.get(uuid)!
    const origin = group.origin ?? [0, 0, 0]
    const parentUuid = parentOf.get(uuid)
    const parentOrigin = parentUuid
      ? (groupsByUuid.get(parentUuid)!.origin ?? [0, 0, 0])
      : [0, 0, 0]
    // Blockbench stores bone origins in world space; glTF node translations are
    // relative to the parent bone, so the bind matrix must compose the same
    // local offset as the node above, otherwise child inverse bind matrices
    // double-count every ancestor translation.
    const localOffset: Vec3 = [
      origin[0] - parentOrigin[0]!,
      origin[1] - parentOrigin[1]!,
      origin[2] - parentOrigin[2]!,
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
  const { materials, images, glbTextures, samplers, materialForTexture } =
    createTextureMaterials(builder, textures)

  // Per-region, per-material geometry.
  const buckets = new Map<string, Bucket>() // key `${region}|${materialIndex}` -> { region, material, positions... }
  const ensureBucket = (
    region: string,
    materialIndex: number,
    material: object,
  ) => {
    const key = `${region}|${materialIndex}`
    if (!buckets.has(key)) {
      buckets.set(key, {
        region,
        material: materialIndex,
        materialName: material,
        faces: [],
      })
    }
    return buckets.get(key)!
  }

  for (const cube of cubesByUuid.values()) {
    const boneUuid = boneOfCube.get(cube.uuid)
    if (!boneUuid) continue
    const boneName = groupsByUuid.get(boneUuid)!.name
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
        materials[materialIndex]!,
      )
      const corners = faceCorners(direction, x0, y0, z0, x1, y1, z1)
      const normal = FACE_NORMALS[direction as FaceDirection]
      // Validate winding: (TL, BL, BR) cross product must point along the normal.
      const winding = cross(
        sub(corners[3], corners[0]),
        sub(corners[2], corners[0]),
      )
      const dot =
        winding[0] * normal[0] + winding[1] * normal[1] + winding[2] * normal[2]
      if (dot <= 0) throw new Error(`Bad winding on ${cube.name}/${direction}`)
      const uvs = faceUvQuad(face, texture)
      bucket.faces.push({
        corners: corners.map((corner) =>
          rotateVector(sub(corner, pivot), cubeRotation).map(
            (value, i) => value + pivot[i]!,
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
  const boneRootNode = boneIndexOf(order[0]!)
  nodes[meshRenderRoot]!.children!.push(boneRootNode)

  const meshes: GltfMesh[] = []
  for (const region of REGIONS) {
    const regionBuckets = [...buckets.values()].filter(
      (bucket) => bucket.region === region,
    )
    if (regionBuckets.length === 0) continue
    const primitives: GltfMesh['primitives'] = []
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
          const corner = face.corners[i]!
          positions.set(corner, vertex * 3)
          normals.set(normalize(face.normal), vertex * 3)
          texcoords.set(face.uvs[i]!, vertex * 2)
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
    nodes[meshRenderRoot]!.children!.push(meshNodeIndex)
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
  const animations: GltfAnimation[] = []
  const boneUuidByName = new Map(
    model.groups.map((group) => [group.name, group.uuid]),
  )
  for (const animation of model.animations ?? []) {
    const channels: GltfAnimation['channels'] = []
    const samplersList: GltfAnimation['samplers'] = []
    const length = animation.length ?? 0.1
    for (const animator of Object.values(animation.animators ?? {})) {
      const keyframes = animator.keyframes ?? []
      if (keyframes.length === 0) continue
      const boneUuid = boneUuidByName.get(animator.name)
      if (!boneUuid) continue
      const nodeIndex = boneIndexOf(boneUuid)
      const channelsByType = new Map<string, BbKeyframe[]>()
      for (const keyframe of keyframes) {
        if (!channelsByType.has(keyframe.channel))
          channelsByType.set(keyframe.channel, [])
        channelsByType.get(keyframe.channel)!.push(keyframe)
      }
      for (const [channel, list] of channelsByType) {
        const sorted = [...list].sort((a, b) => a.time - b.time)
        const times: number[] = []
        let outputs: number[] = []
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
            const rest = nodes[nodeIndex]!.translation ?? [0, 0, 0]
            times.push(keyframe.time)
            outputs = outputs.concat([rest[0]! + x, rest[1]! + y, rest[2]! + z])
          } else if (channel === 'scale') {
            times.push(keyframe.time)
            outputs = outputs.concat([x, y, z])
          }
        }
        if (times.length === 0) continue
        // Repeat the pose at the clip length so Three.js keeps the pose while playing.
        if (times[times.length - 1]! < length) {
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
  const gltf: GltfDocument = {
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

function main() {
  const [, , sourcePath, outputPath] = process.argv
  if (!sourcePath || !outputPath) {
    console.error(
      'Usage: node tools/character/export-character-glb.ts <source.bbmodel> <output.glb>',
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
        bones: gltf.skins![0]!.joints.length,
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
