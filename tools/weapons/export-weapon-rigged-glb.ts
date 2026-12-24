#!/usr/bin/env node
/**
 * Export a Blockbench weapon source (`.bbmodel`) to a self-contained `.glb`
 * rigged on the character skeleton (`character-base`, rigVersion 1).
 *
 * The weapon is no longer animated on its own: it is held and manipulated by
 * the character's arms and hands. The exported file therefore carries:
 *
 * - the weapon geometry, pivots and material families of the `.bbmodel`;
 * - the frozen 78-bone skeleton of `character-base.glb` (same names, hierarchy
 *   and pivots) and its `arms` + `hands` skinned region meshes, so the weapon
 *   asset replaces the character's arms without duplicating the rig;
 * - the weapon rigidly attached to `hand_right` (the palm wraps the grip, the
 *   index finger sits on the trigger);
 * - first-person (`fp_*`) and third-person (`tp_*`) clips for every character
 *   state, solved with a two-bone arm IK on the character rig and merged with
 *   the weapon part animations of the `.bbmodel` (bolt, magazine, charging
 *   handle, trigger, sights).
 *
 * Units: 1 Blockbench unit = `WEAPON_SCALE` metres. The character rig is in
 * metres (1.78 m tall, 0.50 m arm reach), and at 0.05 m an 81 cm assault rifle
 * can be shouldered with the support hand on the handguard inside that reach.
 *
 * Usage:
 *   node tools/weapons/export-weapon-rigged-glb.ts \
 *     --source public/assets/models/weapons/sources/assault-rifle.bbmodel \
 *     --materials tools/weapons/materials/assault-rifle.materials.json \
 *     --output public/assets/models/weapons/assault-rifle.glb
 */

import { pathToFileURL } from 'node:url'
import { readFileSync, writeFileSync } from 'node:fs'
import {
  loadCharacterRig,
  CHARACTER_BASE_PATH,
} from './character-rig-source.ts'
import type { RigMaterial } from './character-rig-source.ts'
import { buildWeaponRigClips } from './weapon-rig-animations.ts'
import type {
  Anchors,
  PartClips,
  PartKey,
  PartTrack,
} from './weapon-rig-animations.ts'
import type {
  Accessor,
  AccessorOptions,
  BbCube,
  BbGroup,
  BbKeyframe,
  BbModel,
  BbOutlinerEntry,
  BufferView,
  FaceDirection,
  GltfAnimation,
  GltfNode,
  Quat,
  Vec2,
  Vec3,
  ViewOptions,
} from '../character/glb-common.ts'

/** A weapon `.bbmodel` source. */
export type WeaponModel = BbModel & {
  resolution?: { width?: number; height?: number }
  textures: NonNullable<BbModel['textures']>
}

/** Maps cube names to material families and carries their PBR values. */
export interface MaterialRules {
  rules: { cubes?: string[]; match?: string; material: string }[]
  default: string
  materials?: Record<
    string,
    { metallic?: number; roughness?: number; emissive?: number[] }
  >
}

export interface Atlas {
  bytes: Buffer
  name: string | undefined
}

interface Primitive {
  family: string
  positions: number[]
  normals: number[]
  uvs: number[]
  indices: number[]
}

export type WeaponNode = GltfNode & {
  translation: number[]
  children: number[]
}

/** A material as written in the exported glTF. */
type OutputMaterial =
  | RigMaterial
  | {
      name: string
      pbrMetallicRoughness: {
        baseColorFactor: number[]
        metallicFactor: number
        roughnessFactor: number
        baseColorTexture: { index: number; texCoord: number }
      }
      emissiveFactor: number[]
      alphaMode: string
      doubleSided: boolean
    }

interface CharacterMesh {
  name: string
  primitives: {
    attributes: Record<string, number>
    indices: number
    material: number
    mode: number
  }[]
}

export interface RiggedGlbOptions {
  source: string
  materials: string
  atlas?: string
  output?: string | null
  character?: string
  scale?: number
}

/** Metres per Blockbench unit for weapon sources. */
export const WEAPON_SCALE = 0.05

const DEG = Math.PI / 180

/** Face order and outward normal of every Blockbench cube face. */
const FACES: { id: FaceDirection; normal: Vec3 }[] = [
  { id: 'north', normal: [0, 0, -1] },
  { id: 'east', normal: [1, 0, 0] },
  { id: 'south', normal: [0, 0, 1] },
  { id: 'west', normal: [-1, 0, 0] },
  { id: 'up', normal: [0, 1, 0] },
  { id: 'down', normal: [0, -1, 0] },
]

/**
 * Corner positions of a Blockbench cube face in TL, TR, BR, BL order seen from
 * outside the cube, matching the UV rectangle of the face.
 */
function faceCorners(
  face: FaceDirection,
  [x0, y0, z0]: Vec3,
  [x1, y1, z1]: Vec3,
): Vec3[] {
  switch (face) {
    case 'north':
      return [
        [x1, y1, z0],
        [x0, y1, z0],
        [x0, y0, z0],
        [x1, y0, z0],
      ]
    case 'south':
      return [
        [x0, y1, z1],
        [x1, y1, z1],
        [x1, y0, z1],
        [x0, y0, z1],
      ]
    case 'east':
      return [
        [x1, y1, z1],
        [x1, y1, z0],
        [x1, y0, z0],
        [x1, y0, z1],
      ]
    case 'west':
      return [
        [x0, y1, z0],
        [x0, y1, z1],
        [x0, y0, z1],
        [x0, y0, z0],
      ]
    case 'up':
      return [
        [x0, y1, z0],
        [x1, y1, z0],
        [x1, y1, z1],
        [x0, y1, z1],
      ]
    case 'down':
      return [
        [x1, y0, z0],
        [x0, y0, z0],
        [x0, y0, z1],
        [x1, y0, z1],
      ]
    default:
      throw new Error(`Unknown face direction "${face}"`)
  }
}

/** UV corners matching `faceCorners` order, from a Blockbench pixel rect. */
function uvCorners([u0, v0, u1, v1]: number[]): Vec2[] {
  return [
    [u0!, v0!],
    [u1!, v0!],
    [u1!, v1!],
    [u0!, v1!],
  ]
}

function cross(a: number[], b: number[]) {
  return [
    a[1]! * b[2]! - a[2]! * b[1]!,
    a[2]! * b[0]! - a[0]! * b[2]!,
    a[0]! * b[1]! - a[1]! * b[0]!,
  ]
}

/** CCW winding check shared with the character exporter. */
function windingDot(corners: number[][], normal: Vec3) {
  const a = [
    corners[3]![0]! - corners[0]![0]!,
    corners[3]![1]! - corners[0]![1]!,
    corners[3]![2]! - corners[0]![2]!,
  ]
  const b = [
    corners[2]![0]! - corners[0]![0]!,
    corners[2]![1]! - corners[0]![1]!,
    corners[2]![2]! - corners[0]![2]!,
  ]
  const c = cross(a, b)
  return c[0]! * normal[0] + c[1]! * normal[1] + c[2]! * normal[2]
}

function round(value: number, digits = 5) {
  const f = 10 ** digits
  return Math.round(value * f) / f
}

function parseArgs(argv: string[]) {
  const args: Record<string, string | undefined> = {}
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i]!
    if (!key.startsWith('--')) continue
    args[key.slice(2)] = argv[i + 1]
    i += 1
  }
  return args
}

function materialFor(rules: MaterialRules, cubeName: string) {
  for (const rule of rules.rules) {
    if (rule.cubes && rule.cubes.includes(cubeName)) return rule.material
    if (rule.match && new RegExp(rule.match).test(cubeName))
      return rule.material
  }
  return rules.default
}

/** Read the atlas PNG embedded in the bbmodel texture (or an external file). */
export function readAtlas(bbmodel: WeaponModel, atlasPath?: string): Atlas {
  if (atlasPath) {
    return {
      bytes: readFileSync(atlasPath),
      name: bbmodel.textures[0]?.name ?? bbmodel.name,
    }
  }
  const texture = bbmodel.textures[0]
  if (!texture || !texture.source) {
    throw new Error('The bbmodel has no embedded texture')
  }
  const comma = texture.source.indexOf(',')
  return {
    bytes: Buffer.from(texture.source.slice(comma + 1), 'base64'),
    name: texture.name ?? bbmodel.name,
  }
}

/** Quaternion of the right-hand palm mount on the weapon (weapon to hand). */
export function handAttachment(anchors: Anchors) {
  // HAND_BASIS.right from weapon-animations: importing the constants would
  // create a cycle, so the palm mount is recomputed from the same contract.
  const grip = anchors.grip
  const mount: Vec3 = [0, -0.062, -0.005] // Hand-to-weapon rotation of the right palm: weapon up along the thumb
  // side, muzzle along the fingers, weapon right along the back of the hand.
  const handToWeapon = [
    [1, 0, 0],
    [0, 0, 1],
    [0, -1, 0],
  ]
  // Its inverse (weapon to hand) is the node rotation of the weapon.
  const weaponToHand: [Vec3, Vec3, Vec3] = [
    [1, 0, 0],
    [0, 0, -1],
    [0, 1, 0],
  ]
  const apply = (m: [Vec3, Vec3, Vec3], v: Vec3): Vec3 => [
    m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2],
    m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2],
    m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2],
  ]
  const t = apply(weaponToHand, [-grip[0], -grip[1], -grip[2]])
  const translation: Vec3 = [mount[0] + t[0], mount[1] + t[1], mount[2] + t[2]]
  // Quaternion of the weapon-to-hand rotation (X strafe, Y up, Z back).
  const quaternion: Quat = [Math.sin(-Math.PI / 4), 0, 0, Math.cos(Math.PI / 4)]
  return { translation, quaternion }
}

/**
 * Build the weapon part tree, its meshes and its part animations.
 */
export function buildWeapon(
  bbmodel: WeaponModel,
  rules: MaterialRules,
  // Kept for call-site symmetry with the other exporters.
  atlas: Atlas,
  { scale, slug }: { scale: number; slug: string },
) {
  const width = bbmodel.resolution?.width ?? 128
  const height = bbmodel.resolution?.height ?? 128
  const cubesByUuid = new Map(bbmodel.elements.map((cube) => [cube.uuid, cube]))
  const groupByUuid = new Map(
    bbmodel.groups.map((group) => [group.uuid, group]),
  )

  const rootGroup = bbmodel.groups.find((group) => group.name === slug)
  if (!rootGroup) {
    throw new Error(`The bbmodel has no root group named "${slug}"`)
  }

  /** Node name of a weapon group: `<slug>-weapon` for the root, `<slug>_<group>` otherwise. */
  const nodeNameOf = (group: BbGroup) =>
    group.uuid === rootGroup.uuid ? `${slug}-weapon` : `${slug}_${group.name}`

  /** Outliner entries (children list) of every group. */
  type Entry = Exclude<BbOutlinerEntry, string>
  const entryByUuid = new Map<string, Entry>()
  const walkOutliner = (node: Entry) => {
    for (const child of node.children ?? []) {
      if (typeof child === 'object') {
        entryByUuid.set(child.uuid, child)
        walkOutliner(child)
      }
    }
  }
  for (const node of bbmodel.outliner ?? []) {
    if (typeof node === 'object') {
      entryByUuid.set(node.uuid, node)
      walkOutliner(node)
    }
  }

  /** Cubes owned directly by a group: nested groups keep their own cubes. */
  const groupCubes = new Map(
    bbmodel.groups.map((group): [string, BbCube[]] => [group.uuid, []]),
  )
  for (const group of bbmodel.groups) {
    const entry = entryByUuid.get(group.uuid)
    for (const child of entry?.children ?? []) {
      if (typeof child !== 'string') continue
      const cube = cubesByUuid.get(child)
      if (cube) groupCubes.get(group.uuid)!.push(cube)
    }
  }

  const boxOf = (groupUuid: string) => {
    const cubes = groupCubes.get(groupUuid) ?? []
    if (cubes.length === 0) return null
    const min = [Infinity, Infinity, Infinity]
    const max = [-Infinity, -Infinity, -Infinity]
    for (const cube of cubes) {
      for (let axis = 0; axis < 3; axis += 1) {
        min[axis] = Math.min(min[axis]!, cube.from[axis]!, cube.to[axis]!)
        max[axis] = Math.max(max[axis]!, cube.from[axis]!, cube.to[axis]!)
      }
    }
    return {
      min: min.map((v) => v * scale) as Vec3,
      max: max.map((v) => v * scale) as Vec3,
    }
  }

  const boxOfName = (name: string) => {
    const group = bbmodel.groups.find((entry) => entry.name === name)
    if (!group) throw new Error(`The bbmodel has no "${name}" group`)
    // Every anchor group of a weapon source owns at least one cube.
    return boxOf(group.uuid)!
  }

  /** Nodes of the weapon tree, emitted depth-first under the weapon root. */
  const nodes: WeaponNode[] = []
  const meshList: { name: string; primitives: Primitive[] }[] = []
  const groupNodeIndex = new Map<string, number>()

  const buildMesh = (group: BbGroup, cubeUuids: string[]) => {
    const origin: Vec3 = group.origin ?? [0, 0, 0]
    const byMaterial = new Map<string, BbCube[]>()
    for (const uuid of cubeUuids) {
      const cube = cubesByUuid.get(uuid)
      if (!cube) continue
      const family = materialFor(rules, cube.name)
      if (!byMaterial.has(family)) byMaterial.set(family, [])
      byMaterial.get(family)!.push(cube)
    }
    const primitives: Primitive[] = []
    for (const [family, cubes] of byMaterial) {
      const positions: number[] = []
      const normals: number[] = []
      const uvs: number[] = []
      const indices: number[] = []
      for (const cube of cubes) {
        for (const face of FACES) {
          const data = cube.faces?.[face.id]
          if (!data || data.texture == null || !data.uv) continue
          const corners = faceCorners(face.id, cube.from, cube.to).map(
            (corner): Vec3 => [
              (corner[0] - origin[0]) * scale,
              (corner[1] - origin[1]) * scale,
              (corner[2] - origin[2]) * scale,
            ],
          )
          if (windingDot(corners, face.normal) <= 0)
            throw new Error(`Bad winding on ${cube.name}/${face.id}`)
          const uvc = uvCorners(data.uv)
          const base = positions.length / 3
          for (let i = 0; i < 4; i += 1) {
            positions.push(corners[i]![0], corners[i]![1], corners[i]![2])
            normals.push(...face.normal)
            uvs.push(
              round(uvc[i]![0] / width, 6),
              round(uvc[i]![1] / height, 6),
            )
          }
          // CCW order seen from outside: TL, BL, BR, TR.
          indices.push(base, base + 3, base + 2, base, base + 2, base + 1)
        }
      }
      if (positions.length === 0) continue
      primitives.push({ family, positions, normals, uvs, indices })
    }
    return primitives
  }

  const emitGroup = (
    group: BbGroup,
    parentOrigin: Vec3,
    isRoot: boolean,
  ): number => {
    const index = nodes.length
    const origin = group.origin ?? [0, 0, 0]
    const node: WeaponNode = {
      name: nodeNameOf(group),
      translation: [
        round((origin[0] - parentOrigin[0]) * scale, 5),
        round((origin[1] - parentOrigin[1]) * scale, 5),
        round((origin[2] - parentOrigin[2]) * scale, 5),
      ],
      children: [],
    }
    if (isRoot) node.translation = [0, 0, 0]
    nodes.push(node)
    groupNodeIndex.set(group.uuid, index)

    const entry = entryByUuid.get(group.uuid)
    const cubeUuids: string[] = []
    const childGroups: BbGroup[] = []
    for (const child of entry?.children ?? []) {
      if (typeof child === 'string') {
        if (cubesByUuid.has(child)) cubeUuids.push(child)
        else if (groupByUuid.has(child))
          childGroups.push(groupByUuid.get(child)!)
      } else if (groupByUuid.has(child.uuid)) {
        childGroups.push(groupByUuid.get(child.uuid)!)
      }
    }
    const primitives = buildMesh(group, cubeUuids)
    if (primitives.length > 0) {
      node.mesh = meshList.length
      meshList.push({ name: node.name, primitives })
    }
    for (const child of childGroups) {
      node.children.push(emitGroup(child, origin, false))
    }
    return index
  }

  const weaponNodeIndex = emitGroup(
    rootGroup,
    rootGroup.origin ?? [0, 0, 0],
    true,
  )
  // Every weapon node must belong to the root tree; report orphan groups.
  const reachable = new Set<number>()
  const visitReachable = (index: number) => {
    reachable.add(index)
    for (const child of nodes[index]!.children) visitReachable(child)
  }
  visitReachable(weaponNodeIndex)
  const orphans = bbmodel.groups.filter(
    (group) =>
      !groupNodeIndex.has(group.uuid) ||
      !reachable.has(groupNodeIndex.get(group.uuid)!),
  )
  if (orphans.length > 0) {
    throw new Error(
      `The bbmodel has groups outside the "${slug}" root: ${orphans.map((g) => g.name).join(', ')}`,
    )
  }

  // Part animations of the bbmodel, keyed by state (clip) name.
  const partClips: PartClips = {}
  for (const animation of bbmodel.animations ?? []) {
    const tracks: Record<string, PartTrack> = {}
    for (const [groupUuid, animator] of Object.entries(
      animation.animators ?? {},
    )) {
      const group = groupByUuid.get(groupUuid)
      if (!group) continue
      const name = nodeNameOf(group)
      const track = (tracks[name] ??= {})
      const byChannel = new Map<string, BbKeyframe[]>()
      for (const keyframe of animator.keyframes ?? []) {
        if (!byChannel.has(keyframe.channel))
          byChannel.set(keyframe.channel, [])
        byChannel.get(keyframe.channel)!.push(keyframe)
      }
      for (const [channel, keyframes] of byChannel) {
        if (channel !== 'position' && channel !== 'rotation') continue
        const path = channel === 'position' ? 'position' : 'rotation'
        const keys = keyframes
          .map((keyframe): PartKey => {
            const point = keyframe.data_points?.[0] ?? { x: 0, y: 0, z: 0 }
            const x = Number(point.x ?? 0)
            const y = Number(point.y ?? 0)
            const z = Number(point.z ?? 0)
            return {
              time: keyframe.time,
              value:
                path === 'position'
                  ? [x * scale, y * scale, z * scale]
                  : [x, y, z],
            }
          })
          .sort((a, b) => a.time - b.time)
        track[path] = keys
      }
    }
    partClips[animation.name] = { length: animation.length, tracks }
  }

  // Anchor points of the weapon in metres, derived from the cube bounds so
  // the same exporter works for every model.
  const gripBox = boxOfName('grip')
  const grip: Vec3 = [
    0,
    round((gripBox.min[1] + gripBox.max[1]) / 2, 4),
    round((gripBox.min[2] + gripBox.max[2]) / 2, 4),
  ]
  // Akimbo weapons (a pistol in each hand) declare a `support_grip` group for
  // the left-hand grip: the support palm lands on the centre of its box, on
  // every axis (the offhand pistol is off-centre). Weapons without it keep the
  // handguard-derived anchor used by every long gun.
  const supportGroup = bbmodel.groups.find(
    (entry) => entry.name === 'support_grip',
  )
  const supportBox = supportGroup ? boxOf(supportGroup.uuid) : null
  const handguardBox = boxOfName('handguard')
  const handguardSpan = handguardBox.max[2] - handguardBox.min[2]
  const handguard: Vec3 = supportBox
    ? [
        round((supportBox.min[0] + supportBox.max[0]) / 2, 4),
        round((supportBox.min[1] + supportBox.max[1]) / 2, 4),
        round((supportBox.min[2] + supportBox.max[2]) / 2, 4),
      ]
    : [
        0,
        round(handguardBox.min[1] - 0.006, 4),
        round(handguardBox.max[2] - handguardSpan * 0.3, 4),
      ]
  const magazineBox = boxOfName('magazine')
  const magazine: Vec3 = [
    0,
    round(magazineBox.min[1], 4),
    round((magazineBox.min[2] + magazineBox.max[2]) / 2, 4),
  ]
  const chargingHandleBox = boxOfName('charging_handle')
  const chargingHandle: Vec3 = [
    0,
    round((chargingHandleBox.min[1] + chargingHandleBox.max[1]) / 2, 4),
    round(chargingHandleBox.min[2], 4),
  ]
  // Height of the sight line: top of the scope or rear sight, else of the
  // whole weapon.
  const sightCubes = bbmodel.elements.filter((cube) =>
    /^(scope|sight_rear)/.test(cube.name),
  )
  const sightHeight = round(
    Math.max(
      ...(sightCubes.length > 0 ? sightCubes : bbmodel.elements).map(
        (cube) => Math.max(cube.from[1], cube.to[1]) * scale,
      ),
    ),
    4,
  )
  const magazineNode = `${slug}_magazine`
  const chargingHandleNode = `${slug}_charging_handle`

  return {
    nodes,
    meshes: meshList,
    weaponNodeIndex,
    partClips,
    anchors: {
      grip,
      handguard,
      magazine,
      chargingHandle,
      sightHeight,
      magazineNode,
      chargingHandleNode,
    },
  }
}

// ---------------------------------------------------------------------------
// GLB assembly
// ---------------------------------------------------------------------------

class GlbWriter {
  declare chunks: Uint8Array[]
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
    this.chunks.push(bytes)
    this.byteLength += bytes.byteLength
    this.bufferViews.push(view)
    return this.bufferViews.length - 1
  }

  addAccessor(
    data: NodeJS.TypedArray,
    { componentType, type, count, target, min, max }: AccessorOptions,
  ) {
    const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength)
    const bufferView = this.pushView(bytes, { target })
    const accessor: Accessor = { bufferView, componentType, count, type }
    if (min) accessor.min = min
    if (max) accessor.max = max
    this.accessors.push(accessor)
    return this.accessors.length - 1
  }

  addVectorAccessor(
    array: ArrayLike<number> & NodeJS.TypedArray,
    type: string,
  ) {
    const components = type === 'VEC2' ? 2 : type === 'VEC3' ? 3 : 4
    const min = new Array<number>(components).fill(Infinity)
    const max = new Array<number>(components).fill(-Infinity)
    for (let i = 0; i < array.length; i += components) {
      for (let c = 0; c < components; c += 1) {
        min[c] = Math.min(min[c]!, Number(array[i + c]))
        max[c] = Math.max(max[c]!, Number(array[i + c]))
      }
    }
    return this.addAccessor(array, {
      componentType: 5126,
      type,
      count: array.length / components,
      target: 34962,
      min,
      max,
    })
  }

  toBuffer() {
    const data = Buffer.concat(this.chunks)
    const pad = (4 - (data.byteLength % 4)) % 4
    return pad > 0 ? Buffer.concat([data, Buffer.alloc(pad)]) : data
  }
}

function packGlb(gltf: object, binary: Buffer) {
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

/**
 * Export one weapon on the character rig.
 */
export function exportWeaponRiggedGlb({
  source,
  materials,
  atlas,
  output,
  character = CHARACTER_BASE_PATH,
  scale = WEAPON_SCALE,
}: RiggedGlbOptions) {
  const bbmodel = JSON.parse(readFileSync(source, 'utf8')) as WeaponModel
  const rules = JSON.parse(readFileSync(materials, 'utf8')) as MaterialRules
  const slug = bbmodel.name ?? 'weapon'
  const atlasFile = readAtlas(bbmodel, atlas)
  const rig = loadCharacterRig(character)

  const weapon = buildWeapon(bbmodel, rules, atlasFile, { scale, slug })
  const attachment = handAttachment(weapon.anchors)

  const writer = new GlbWriter()
  const nodes: GltfNode[] = []
  const meshes: CharacterMesh[] = []
  const materialsList: OutputMaterial[] = []
  const images: { name?: string; mimeType: string; bufferView: number }[] = []
  const textures: { sampler: number; source: number; name?: string }[] = []

  const addImage = (image: {
    name?: string
    mimeType: string
    bytes: Buffer
  }) => {
    const view = writer.pushView(image.bytes)
    images.push({
      name: image.name,
      mimeType: image.mimeType,
      bufferView: view,
    })
    return images.length - 1
  }

  // --- weapon materials and atlas -----------------------------------------

  const weaponMaterialNames = [
    ...new Set(
      weapon.meshes.flatMap((mesh) => mesh.primitives.map((p) => p.family)),
    ),
  ]
  const atlasImage = addImage({
    name: atlasFile.name,
    mimeType: 'image/png',
    bytes: atlasFile.bytes,
  })
  textures.push({ sampler: 0, source: atlasImage, name: atlasFile.name })
  for (const name of weaponMaterialNames) {
    const def = rules.materials?.[name] ?? { metallic: 0, roughness: 0.8 }
    materialsList.push({
      name,
      pbrMetallicRoughness: {
        baseColorFactor: [1.0, 1.0, 1.0, 1.0],
        metallicFactor: def.metallic ?? 0,
        roughnessFactor: def.roughness ?? 0.8,
        baseColorTexture: { index: 0, texCoord: 0 },
      },
      emissiveFactor: def.emissive ?? [0.0, 0.0, 0.0],
      alphaMode: 'OPAQUE',
      doubleSided: false,
    })
  }

  // --- character materials, images and textures ---------------------------

  const characterMaterialOffset = materialsList.length
  const characterTextureOffset = textures.length
  for (const image of rig.images) addImage(image)
  for (const texture of rig.textures) {
    textures.push({
      sampler: 0,
      source: texture.source + characterTextureOffset,
      name: texture.name,
    })
  }
  for (const material of rig.materials) {
    const copy = JSON.parse(JSON.stringify(material)) as RigMaterial
    if (copy.pbrMetallicRoughness?.baseColorTexture) {
      copy.pbrMetallicRoughness.baseColorTexture.index += characterTextureOffset
    }
    materialsList.push(copy)
  }

  // --- nodes ---------------------------------------------------------------

  // Node 0: asset root, holding the skeleton root and the skinned regions.
  const rootIndex = nodes.length
  nodes.push({ name: slug, children: [] })

  // Skeleton: same nodes, translations and hierarchy as `character-base`.
  const boneIndexByName = new Map<string, number>()
  const boneStart = nodes.length
  for (const bone of rig.bones) {
    const node: GltfNode = { name: bone.name }
    if (bone.translation.some((v) => Math.abs(v) > 1e-9)) {
      node.translation = bone.translation.map((v) => round(v, 6))
    }
    if (bone.rotation.some((v, i) => Math.abs(v - (i === 3 ? 1 : 0)) > 1e-9)) {
      node.rotation = bone.rotation
    }
    node.children = []
    boneIndexByName.set(bone.name, nodes.length)
    nodes.push(node)
  }
  for (const bone of rig.bones) {
    if (!bone.parent) continue
    const parent = nodes[boneIndexByName.get(bone.parent)!]!
    parent.children!.push(boneIndexByName.get(bone.name)!)
  }
  const boneRoot = boneIndexByName.get(rig.skeletonRoot)!
  // Weapon tree: attached to the right hand, addressed in weapon space.
  const weaponRoot = weapon.nodes[0]!
  const weaponNode: WeaponNode = {
    name: weaponRoot.name,
    translation: attachment.translation.map((v) => round(v, 5)),
    rotation: attachment.quaternion,
    children: [],
  }
  const weaponStart = nodes.length
  const remap = new Map<number, number>()
  for (let i = 0; i < weapon.nodes.length; i += 1) {
    remap.set(i, weaponStart + i)
  }
  nodes.push(weaponNode)
  for (let i = 1; i < weapon.nodes.length; i += 1) {
    const source = weapon.nodes[i]!
    nodes.push({
      ...source,
      children: [],
    })
  }
  for (let i = 1; i < weapon.nodes.length; i += 1) {
    const source = weapon.nodes[i]!
    const node = nodes[weaponStart + i]!
    node.children = source.children.map((child) => remap.get(child)!)
    if (source.mesh !== undefined) node.mesh = meshes.length + source.mesh
  }
  weaponNode.children = weaponRoot.children.map((child) => remap.get(child)!)
  if (weaponRoot.mesh !== undefined) {
    weaponNode.mesh = meshes.length + weaponRoot.mesh
  }
  nodes[boneIndexByName.get('hand_right')!]!.children!.push(weaponStart)

  // Weapon meshes.
  for (const mesh of weapon.meshes) {
    const primitives = []
    for (const primitive of mesh.primitives) {
      const positions = new Float32Array(primitive.positions)
      const normals = new Float32Array(primitive.normals)
      const uvs = new Float32Array(primitive.uvs)
      const useShort = positions.length / 3 <= 65535
      const indices = useShort
        ? new Uint16Array(primitive.indices)
        : new Uint32Array(primitive.indices)
      primitives.push({
        attributes: {
          POSITION: writer.addVectorAccessor(positions, 'VEC3'),
          NORMAL: writer.addAccessor(normals, {
            componentType: 5126,
            type: 'VEC3',
            count: positions.length / 3,
            target: 34962,
          }),
          TEXCOORD_0: writer.addVectorAccessor(uvs, 'VEC2'),
        },
        indices: writer.addAccessor(indices, {
          componentType: useShort ? 5123 : 5125,
          type: 'SCALAR',
          count: indices.length,
          target: 34963,
        }),
        material: weaponMaterialNames.indexOf(primitive.family),
        mode: 4,
      })
    }
    meshes.push({ name: mesh.name, primitives })
  }

  // Character arm and hand region meshes (skinned on the shared skeleton).
  for (const region of rig.regions) {
    const primitives = []
    for (const primitive of region.primitives) {
      const vertexCount = primitive.positions.length / 3
      primitives.push({
        attributes: {
          POSITION: writer.addVectorAccessor(primitive.positions, 'VEC3'),
          NORMAL: writer.addAccessor(primitive.normals, {
            componentType: 5126,
            type: 'VEC3',
            count: vertexCount,
            target: 34962,
          }),
          TEXCOORD_0: writer.addVectorAccessor(primitive.texcoords, 'VEC2'),
          JOINTS_0: writer.addAccessor(primitive.joints, {
            componentType: 5123,
            type: 'VEC4',
            count: vertexCount,
            target: 34962,
          }),
          WEIGHTS_0: writer.addAccessor(primitive.weights, {
            componentType: 5126,
            type: 'VEC4',
            count: vertexCount,
            target: 34962,
          }),
        },
        indices: writer.addAccessor(primitive.indices, {
          componentType: 5123,
          type: 'SCALAR',
          count: primitive.indices.length,
          target: 34963,
        }),
        material: primitive.material + characterMaterialOffset,
        mode: 4,
      })
    }
    const meshIndex = meshes.length
    meshes.push({ name: region.name, primitives })
    const nodeIndex = nodes.length
    nodes.push({ name: region.name, mesh: meshIndex, skin: 0 })
    nodes[rootIndex]!.children!.push(nodeIndex)
  }
  nodes[rootIndex]!.children!.unshift(boneRoot)
  // --- animations ----------------------------------------------------------

  const { clips, warnings } = buildWeaponRigClips({
    slug,
    rig,
    anchors: weapon.anchors,
    partClips: weapon.partClips,
  })

  const animations: GltfAnimation[] = []
  for (const clip of clips) {
    const samplers: GltfAnimation['samplers'] = []
    const channels: GltfAnimation['channels'] = []
    for (const channel of clip.channels) {
      const nodeIndex =
        boneIndexByName.get(channel.node) ?? nodeIndexByName(channel.node)
      if (nodeIndex === undefined) {
        throw new Error(
          `Clip ${clip.name} targets unknown node "${channel.node}"`,
        )
      }
      let values = channel.values
      if (channel.path === 'translation' && channel.relative) {
        const rest = nodes[nodeIndex]!.translation ?? [0, 0, 0]
        const shifted = new Float32Array(values.length)
        for (let i = 0; i < values.length; i += 3) {
          shifted[i] = rest[0]! + values[i]!
          shifted[i + 1] = rest[1]! + values[i + 1]!
          shifted[i + 2] = rest[2]! + values[i + 2]!
        }
        values = shifted
      }
      const input = writer.addAccessor(channel.times, {
        componentType: 5126,
        type: 'SCALAR',
        count: channel.times.length,
        min: [Math.min(...channel.times)],
        max: [Math.max(...channel.times)],
      })
      const output = writer.addVectorAccessor(
        values,
        channel.path === 'rotation' ? 'VEC4' : 'VEC3',
      )
      samplers.push({ input, output, interpolation: 'LINEAR' })
      channels.push({
        sampler: samplers.length - 1,
        target: { node: nodeIndex, path: channel.path },
      })
    }
    animations.push({ name: clip.name, channels, samplers })
  }

  function nodeIndexByName(name: string) {
    for (let i = weaponStart; i < nodes.length; i += 1) {
      if (nodes[i]!.name === name) return i
    }
    return undefined
  }

  // --- assemble ------------------------------------------------------------

  // The inverse bind matrices have to be appended to the binary chunk before
  // it is serialised, otherwise the skin accessor points past the end of the
  // buffer (and the loader gets no bind matrices at all).
  const inverseBindMatrices = writer.addAccessor(rig.inverseBindMatrices, {
    componentType: 5126,
    type: 'MAT4',
    count: rig.bones.length,
  })
  const binary = writer.toBuffer()
  const gltf = {
    asset: {
      version: '2.0',
      generator: 'pixel-siege weapon pipeline (character rig)',
      extras: {
        weapon: slug,
        source: `public/assets/models/weapons/sources/${slug}.bbmodel`,
        rigVersion: rig.rigVersion,
        weaponScale: scale,
      },
    },
    scene: 0,
    scenes: [
      {
        name: slug,
        nodes: [rootIndex],
        extras: { rigVersion: rig.rigVersion },
      },
    ],
    nodes,
    meshes,
    skins: [
      {
        name: `${slug}-skin`,
        joints: rig.bones.map((bone) => boneIndexByName.get(bone.name)!),
        skeleton: boneRoot,
        inverseBindMatrices,
      },
    ],
    materials: materialsList,
    textures,
    images,
    samplers: [
      { magFilter: 9728, minFilter: 9728, wrapS: 33071, wrapT: 33071 },
    ],
    accessors: writer.accessors,
    bufferViews: writer.bufferViews,
    buffers: [{ byteLength: binary.byteLength }],
    animations,
  }
  const glb = packGlb(gltf, binary)
  if (output) writeFileSync(output, glb)
  return { gltf, glb, warnings, anchors: weapon.anchors, boneStart }
}

const invokedDirectly =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href

if (invokedDirectly) {
  const args = parseArgs(process.argv.slice(2))
  if (!args.source || !args.materials || !args.output) {
    console.error(
      'Usage: node tools/weapons/export-weapon-rigged-glb.ts --source <file.bbmodel> --materials <file.materials.json> --output <file.glb> [--atlas <file.png>] [--character <character-base.glb>]',
    )
    process.exit(1)
  }
  const result = exportWeaponRiggedGlb({
    source: args.source,
    materials: args.materials,
    output: args.output,
    atlas: args.atlas,
    character: args.character ?? CHARACTER_BASE_PATH,
  })
  for (const warning of result.warnings) console.warn(`warning: ${warning}`)
  console.log(
    JSON.stringify(
      {
        output: args.output,
        nodes: result.gltf.nodes.length,
        meshes: result.gltf.meshes.length,
        materials: result.gltf.materials.map((material) => material.name),
        images: result.gltf.images.length,
        animations: result.gltf.animations.length,
        rigVersion: result.gltf.asset.extras.rigVersion,
        warnings: result.warnings.length,
      },
      null,
      2,
    ),
  )
}
