/**
 * Reads the frozen character rig contract (`character-base.glb`) so weapon
 * assets can embed the real skeleton and the character's arms and hands
 * instead of duplicating them.
 *
 * The character `.glb` is produced by `tools/character/export-character-glb.ts`
 * and documented in `docs/character-rig.md`: bone names, hierarchy, pivots and
 * `rigVersion` are the contract every weapon animation targets.
 */

import { readFileSync } from 'node:fs'
import type { Quat, Vec3 } from '../character/glb-common.ts'

/** A `[values]` accessor of a parsed `.glb`, as a typed array. */
export type AccessorArray = Float32Array | Uint16Array | Uint32Array

/** The parts of the character glTF JSON read by the weapon pipeline. */
export interface CharacterGltf {
  asset?: { extras?: { rigVersion?: number } }
  nodes: {
    name: string
    children?: number[]
    translation?: Vec3
    rotation?: Quat
  }[]
  skins?: { joints: number[]; inverseBindMatrices: number }[]
  meshes: {
    name: string
    primitives: {
      attributes: {
        POSITION: number
        NORMAL: number
        TEXCOORD_0: number
        JOINTS_0: number
        WEIGHTS_0: number
      }
      indices: number
      material: number
    }[]
  }[]
  materials: {
    name: string
    pbrMetallicRoughness?: {
      baseColorTexture?: { index: number }
      metallicFactor?: number
      roughnessFactor?: number
    }
  }[]
  textures: { source: number; name: string }[]
  images: { name: string; mimeType: string; bufferView: number }[]
  samplers?: GltfSampler[]
  animations?: {
    name: string
    channels: {
      sampler: number
      target: { node: number; path: string }
    }[]
    samplers: { output: number }[]
  }[]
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

export interface GltfSampler {
  magFilter: number
  minFilter: number
  wrapS: number
  wrapT: number
}

export interface Glb {
  json: CharacterGltf
  bin: Buffer
}

export interface RigBone {
  name: string
  translation: Vec3
  rotation: Quat
  parent: string | null
}

export interface RigMaterial {
  name: string
  pbrMetallicRoughness: {
    baseColorTexture?: { index: number }
    metallicFactor: number
    roughnessFactor: number
  }
}

export interface RigImage {
  name: string
  mimeType: string
  bytes: Buffer
}

export interface RigTexture {
  sampler: number
  source: number
  name: string
}

export interface RigPrimitive {
  positions: AccessorArray
  normals: AccessorArray
  texcoords: AccessorArray
  joints: AccessorArray
  weights: AccessorArray
  indices: AccessorArray
  material: number
}

/** Rotation of every finger bone of one hand pose preset. */
export type HandPose = Record<string, Quat>

export type CharacterRig = ReturnType<typeof loadCharacterRig>

export const CHARACTER_BASE_PATH =
  'public/assets/models/character/character-base.glb'

/** Region meshes of the character a weapon asset embeds. */
export const WEAPON_BODY_REGIONS = ['arms', 'hands']

const COMPONENTS: Record<string, number> = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
  MAT4: 16,
}
const COMPONENT_SIZE: Record<number, number> = {
  5126: 4,
  5123: 2,
  5125: 4,
  5121: 1,
}

/** Read a `.glb` file into its JSON chunk and its binary chunk. */
export function readGlbFile(path: string): Glb {
  const buffer = readFileSync(path)
  if (buffer.readUInt32LE(0) !== 0x46546c67) {
    throw new Error(`${path} is not a GLB file`)
  }
  const jsonLength = buffer.readUInt32LE(12)
  const json = JSON.parse(
    buffer.subarray(20, 20 + jsonLength).toString('utf8'),
  ) as CharacterGltf
  const bin = buffer.subarray(20 + jsonLength + 8)
  return { json, bin }
}

/** Read one accessor of a parsed `.glb` into a typed array. */
export function readAccessor(glb: Glb, index: number): AccessorArray {
  const accessor = glb.json.accessors[index]!
  const view = glb.json.bufferViews[accessor.bufferView]!
  const components = COMPONENTS[accessor.type]!
  const size = COMPONENT_SIZE[accessor.componentType]!
  const offset = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
  const stride = view.byteStride ?? components * size
  const Type =
    accessor.componentType === 5126
      ? Float32Array
      : accessor.componentType === 5123
        ? Uint16Array
        : Uint32Array
  const out = new Type(accessor.count * components)
  for (let i = 0; i < accessor.count; i += 1) {
    for (let c = 0; c < components; c += 1) {
      const at = offset + i * stride + c * size
      out[i * components + c] =
        accessor.componentType === 5126
          ? glb.bin.readFloatLE(at)
          : accessor.componentType === 5123
            ? glb.bin.readUInt16LE(at)
            : accessor.componentType === 5125
              ? glb.bin.readUInt32LE(at)
              : glb.bin.readUInt8(at)
    }
  }
  return out
}

/** Name of every node of the rig, in node index order. */
function nodeNames(json: CharacterGltf) {
  return json.nodes.map((node) => node.name)
}

/** Index of the node named `name`, throwing when the rig contract is broken. */
function requireNode(json: CharacterGltf, name: string) {
  const index = json.nodes.findIndex((node) => node.name === name)
  if (index === -1) {
    throw new Error(`character-base.glb is missing the "${name}" node`)
  }
  return index
}

/**
 * Load the skeleton, the arm and hand region meshes and the hand pose presets
 * of the character rig.
 */
export function loadCharacterRig(path: string = CHARACTER_BASE_PATH) {
  const glb = readGlbFile(path)
  const { json } = glb
  const skin = json.skins?.[0]
  if (!skin) throw new Error('character-base.glb has no skin')
  const names = nodeNames(json)
  const rigVersion = json.asset?.extras?.rigVersion
  if (rigVersion !== 1) {
    throw new Error(
      `character-base.glb exposes rigVersion ${rigVersion}, the weapon pipeline targets rigVersion 1`,
    )
  }

  // Rig nodes: the depth-first bone order of the skin joints.
  const joints = skin.joints.map((nodeIndex) => ({
    name: names[nodeIndex]!,
    translation: json.nodes[nodeIndex]!.translation ?? ([0, 0, 0] as Vec3),
    rotation: json.nodes[nodeIndex]!.rotation ?? ([0, 0, 0, 1] as Quat),
  }))
  const jointNames = joints.map((joint) => joint.name)

  // Parent links are read from the glTF node children.
  const parentOf = new Map<number, number>()
  json.nodes.forEach((node, index) => {
    for (const child of node.children ?? []) parentOf.set(child, index)
  })
  const bones: RigBone[] = joints.map((joint, index) => {
    const nodeIndex = skin.joints[index]!
    const parentNode = parentOf.get(nodeIndex)
    const parentName =
      parentNode === undefined ? null : (names[parentNode] ?? null)
    return {
      ...joint,
      parent: jointNames.includes(parentName!) ? parentName : null,
    }
  })
  // World-space rest origins of every bone, used by the arm IK.
  const restWorld: Record<string, Vec3> = {}
  const resolveRest = (name: string): Vec3 => {
    if (restWorld[name]) return restWorld[name]
    const bone = bones.find((entry) => entry.name === name)!
    const local = bone.translation
    const parent: Vec3 = bone.parent ? resolveRest(bone.parent) : [0, 0, 0]
    restWorld[name] = [
      parent[0] + local[0],
      parent[1] + local[1],
      parent[2] + local[2],
    ]
    return restWorld[name]
  }
  for (const bone of bones) resolveRest(bone.name)

  // Skin attributes and inverse bind matrices are copied as-is: the weapon
  // asset reuses the same 78-joint rest pose.
  const inverseBindMatrices = readAccessor(glb, skin.inverseBindMatrices)

  const materials: RigMaterial[] = []
  const images: RigImage[] = []
  const textures: RigTexture[] = []
  const materialIndexByCharacterIndex = new Map<number, number>()
  const imageIndexByCharacterIndex = new Map<number, number>()

  /** Copy one character material and the image it samples into the output. */
  const copyMaterial = (characterMaterialIndex: number): number => {
    if (materialIndexByCharacterIndex.has(characterMaterialIndex)) {
      return materialIndexByCharacterIndex.get(characterMaterialIndex)!
    }
    const material = json.materials[characterMaterialIndex]!
    const textureRef = material.pbrMetallicRoughness?.baseColorTexture?.index
    let textureIndex: number | undefined
    if (textureRef !== undefined) {
      const texture = json.textures[textureRef]!
      let imageIndex = imageIndexByCharacterIndex.get(texture.source)
      if (imageIndex === undefined) {
        const image = json.images[texture.source]!
        const view = json.bufferViews[image.bufferView]!
        const bytes = Buffer.from(
          glb.bin.subarray(
            view.byteOffset ?? 0,
            (view.byteOffset ?? 0) + view.byteLength,
          ),
        )
        images.push({ name: image.name, mimeType: image.mimeType, bytes })
        imageIndex = images.length - 1
        imageIndexByCharacterIndex.set(texture.source, imageIndex)
      }
      textureIndex = textures.length
      textures.push({
        sampler: 0,
        source: imageIndex,
        name: json.textures[textureRef]!.name,
      })
    }
    materials.push({
      name: material.name,
      pbrMetallicRoughness: {
        ...(textureIndex !== undefined
          ? { baseColorTexture: { index: textureIndex } }
          : {}),
        metallicFactor: material.pbrMetallicRoughness?.metallicFactor ?? 0,
        roughnessFactor: material.pbrMetallicRoughness?.roughnessFactor ?? 0.9,
      },
    })
    const index = materials.length - 1
    materialIndexByCharacterIndex.set(characterMaterialIndex, index)
    return index
  }

  const regions = []
  for (const region of WEAPON_BODY_REGIONS) {
    const meshName = `character-base-${region}`
    const meshIndex = json.meshes.findIndex((mesh) => mesh.name === meshName)
    if (meshIndex === -1)
      throw new Error(`character-base.glb has no ${meshName} mesh`)
    const mesh = json.meshes[meshIndex]!
    const primitives = mesh.primitives.map((primitive) => ({
      positions: readAccessor(glb, primitive.attributes.POSITION),
      normals: readAccessor(glb, primitive.attributes.NORMAL),
      texcoords: readAccessor(glb, primitive.attributes.TEXCOORD_0),
      joints: readAccessor(glb, primitive.attributes.JOINTS_0),
      weights: readAccessor(glb, primitive.attributes.WEIGHTS_0),
      indices: readAccessor(glb, primitive.indices),
      material: copyMaterial(primitive.material),
    }))
    regions.push({ name: meshName, primitives })
  }

  // Hand pose presets: the finger rotations they carry seed the weapon clips.
  const poseClips: Record<string, HandPose> = {}
  for (const animation of json.animations ?? []) {
    if (!animation.name.startsWith('pose_hand_')) continue
    const pose: HandPose = {}
    for (const channel of animation.channels) {
      if (channel.target.path !== 'rotation') continue
      const boneName = names[channel.target.node]!
      if (!/^(f_|thumb_)/.test(boneName)) continue
      const values = readAccessor(
        glb,
        animation.samplers[channel.sampler]!.output,
      )
      pose[boneName] = [values[0]!, values[1]!, values[2]!, values[3]!]
    }
    poseClips[animation.name] = pose
  }

  return {
    rigVersion,
    bones,
    restWorld,
    jointNames,
    inverseBindMatrices,
    skeletonRoot: jointNames[0]!,
    regions,
    materials,
    images,
    textures,
    samplers: json.samplers ?? [
      { magFilter: 9728, minFilter: 9728, wrapS: 33071, wrapT: 33071 },
    ],
    poseClips,
  }
}
