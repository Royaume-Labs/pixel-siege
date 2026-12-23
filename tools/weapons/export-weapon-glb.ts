#!/usr/bin/env node
/**
 * Export a Blockbench weapon source (`.bbmodel`) to a self-contained `.glb`.
 *
 * The Blockbench project stays the source of truth: geometry, group pivots,
 * atlas UVs, the embedded 128x128 texture and the animation clips are read
 * from the `.bbmodel` and compiled into a glTF binary ready for `ModelLoader`.
 * Material families (metal, painted metal, polymer, rubber, emissive) come
 * from a rules file that maps cube names to a material and carries the PBR
 * values of each family.
 *
 * Usage:
 *   node tools/weapons/export-weapon-glb.ts \
 *     --source public/assets/models/weapons/sources/assault-rifle.bbmodel \
 *     --materials tools/weapons/materials/assault-rifle.materials.json \
 *     --output public/assets/models/weapons/assault-rifle.glb
 */

import { readFileSync, writeFileSync } from 'node:fs'
import type {
  Accessor,
  BbCube,
  BbKeyframe,
  BufferView,
  FaceDirection,
  GltfAnimation,
  GltfMesh,
  GltfNode,
  Quat,
  Vec2,
  Vec3,
} from '../character/glb-common.ts'
import type { MaterialRules, WeaponModel } from './export-weapon-rigged-glb.ts'

/** Outliner entry of a standalone weapon source: it carries the group data. */
type Entry =
  | string
  | {
      uuid: string
      name?: string
      origin?: Vec3
      rotation?: Vec3
      children?: Entry[]
    }
type ObjectEntry = Exclude<Entry, string>

interface Primitive {
  family: string
  positions: number[]
  normals: number[]
  uvs: number[]
  indices: number[]
}

type OutputNode = GltfNode & { children: number[] }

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
 * Corner positions of each face, in the winding that matches the UV rectangle
 * of the Blockbench face: [x, y, z] per corner, same order as the uvs below.
 * The UV convention is the Blockbench one: u grows along the face width, v
 * grows downwards, exactly like the pixel grid of the atlas.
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

/**
 * UV corners matching `faceCorners` order, from a Blockbench pixel rect.
 * `faceCorners` returns TL, TR, BR, BL seen from outside the face, and the
 * Blockbench rect stores the same top-left origin as glTF: u grows to the
 * right, v grows downwards.
 */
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

/**
 * Same contract as the character exporter: corners are CCW seen from outside
 * the cube, so `TL, BL, BR` cross product points along the face normal.
 */
function windingDot(corners: Vec3[], normal: Vec3) {
  const a = [
    corners[3]![0] - corners[0]![0],
    corners[3]![1] - corners[0]![1],
    corners[3]![2] - corners[0]![2],
  ]
  const b = [
    corners[2]![0] - corners[0]![0],
    corners[2]![1] - corners[0]![1],
    corners[2]![2] - corners[0]![2],
  ]
  const c = cross(a, b)
  return c[0]! * normal[0] + c[1]! * normal[1] + c[2]! * normal[2]
}

/** Euler degrees in Blockbench bone order (ZYX) to a glTF quaternion [x, y, z, w]. */
function eulerDegToQuat([rx, ry, rz]: Vec3): Quat {
  const cx = Math.cos(rx * DEG * 0.5)
  const sx = Math.sin(rx * DEG * 0.5)
  const cy = Math.cos(ry * DEG * 0.5)
  const sy = Math.sin(ry * DEG * 0.5)
  const cz = Math.cos(rz * DEG * 0.5)
  const sz = Math.sin(rz * DEG * 0.5)
  // q = qz * qy * qx (ZYX order, matches the character rig exporter)
  const w = cz * cy * cx + sz * sy * sx
  const x = cz * cy * sx - sz * sy * cx
  const y = cz * sy * cx + sz * cy * sx
  const z = sz * cy * cx - cz * sy * sx
  return [x, y, z, w]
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
function readAtlas(bbmodel: WeaponModel, atlasPath?: string) {
  if (atlasPath) {
    const file = readFileSync(atlasPath)
    return { bytes: file, name: bbmodel.textures[0]?.name ?? bbmodel.name }
  }
  const texture = bbmodel.textures[0]
  if (!texture || !texture.source) {
    throw new Error('The bbmodel has no embedded texture')
  }
  const comma = texture.source.indexOf(',')
  const b64 = texture.source.slice(comma + 1)
  return {
    bytes: Buffer.from(b64, 'base64'),
    name: texture.name ?? bbmodel.name,
  }
}

function exportWeaponGlb({
  source,
  materials,
  atlas,
  output,
}: {
  source: string
  materials: string
  atlas?: string
  output: string
}) {
  const bbmodel = JSON.parse(readFileSync(source, 'utf8')) as WeaponModel
  const rules = JSON.parse(readFileSync(materials, 'utf8')) as MaterialRules
  const { bytes: atlasBytes, name: atlasName } = readAtlas(bbmodel, atlas)
  const width = bbmodel.resolution?.width ?? 128
  const height = bbmodel.resolution?.height ?? 128

  const cubesByUuid = new Map(bbmodel.elements.map((cube) => [cube.uuid, cube]))

  /** Nodes are emitted depth-first so children always follow their parent. */
  const nodes: OutputNode[] = []
  const nodeIndexByGroup = new Map<string, number>()
  const groupOriginByUuid = new Map<string, Vec3>()
  const groupNameByUuid = new Map<string, string>()
  const outliner = (bbmodel.outliner ?? []) as Entry[]

  const RIG_ROOT = 'character-base-rig'
  const rigUuids = new Set<string>()
  const rigRootUuid = (() => {
    const rig = outliner.find(
      (n): n is ObjectEntry => typeof n === 'object' && n.name === RIG_ROOT,
    )
    return rig ? rig.uuid : null
  })()
  for (const group of bbmodel.groups ?? []) {
    groupOriginByUuid.set(group.uuid, group.origin ?? [0, 0, 0])
    groupNameByUuid.set(group.uuid, group.name)
  }
  {
    let inRig = false
    const collect = (node: Entry, flag: boolean) => {
      if (typeof node !== 'object') return
      if (node.name === RIG_ROOT) {
        rigUuids.add(node.uuid)
        flag = true
      }
      if (flag) rigUuids.add(node.uuid)
      for (const child of node.children ?? []) collect(child, flag)
    }
    for (const node of outliner) collect(node, inRig)
  }
  const isRigGroup = (uuid: string) => rigUuids.has(uuid)

  const meshes: {
    groupName: string
    groupUuid: string
    primitives: Primitive[]
  }[] = [] // { primitives }, filled per group node

  /**
   * Collects the mesh primitives of the cubes that belong to one group.
   *
   * Blockbench stores cube corners in model space while the group origin is
   * the node pivot: vertices are emitted relative to that pivot, otherwise the
   * node translation would offset them a second time at load.
   */
  function buildMesh(
    groupName: string,
    groupUuid: string,
    cubeUuids: string[],
  ) {
    const origin = groupOriginByUuid.get(groupUuid) ?? [0, 0, 0]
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
          const corners = faceCorners(face.id, cube.from, cube.to)
          if (windingDot(corners, face.normal) <= 0)
            throw new Error(`Bad winding on ${cube.name}/${face.id}`)
          const uvc = uvCorners(data.uv)
          const base = positions.length / 3
          for (let i = 0; i < 4; i += 1) {
            positions.push(
              corners[i]![0] - origin[0],
              corners[i]![1] - origin[1],
              corners[i]![2] - origin[2],
            )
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
    return { groupName, groupUuid, primitives }
  }

  function emitGroup(node: ObjectEntry, parentOrigin: Vec3): number {
    const index = nodes.length
    nodeIndexByGroup.set(node.uuid, index)
    const origin: Vec3 = node.origin ?? [0, 0, 0]
    const translation = [
      round(origin[0] - parentOrigin[0]),
      round(origin[1] - parentOrigin[1]),
      round(origin[2] - parentOrigin[2]),
    ]
    if (node.name === RIG_ROOT) {
      // Proxy skeleton of the character rig: emitted with raw bone names so the
      // clips bind onto the character bones by name.
      const wrapper: OutputNode = {
        name: `${slug}_rig`,
        translation: [0, 0, 0],
        children: [],
      }
      nodes.push(wrapper)
      const index = nodes.length - 1
      nodeIndexByGroup.set(node.uuid, index)
      for (const child of node.children ?? []) {
        if (typeof child === 'object')
          wrapper.children.push(emitGroup(child, [0, 0, 0]))
      }
      return index
    }
    const entry: OutputNode = { name: node.name!, translation, children: [] }
    if (node.rotation && node.rotation.some((v) => v !== 0)) {
      entry.rotation = eulerDegToQuat(node.rotation)
    }
    nodes.push(entry)

    const cubeUuids: string[] = []
    const childGroups: ObjectEntry[] = []
    for (const child of node.children ?? []) {
      if (typeof child === 'string') {
        if (cubesByUuid.has(child)) cubeUuids.push(child)
        else {
          const group = bbmodel.groups.find((g) => g.uuid === child)
          if (group) childGroups.push(group)
        }
      } else {
        childGroups.push(child)
      }
    }
    const mesh = buildMesh(node.name!, node.uuid, cubeUuids)
    if (mesh.primitives.length > 0) {
      entry.mesh = meshes.length
      meshes.push(mesh)
    }
    for (const child of childGroups) {
      const childIndex = emitGroup(child, origin)
      entry.children.push(childIndex)
    }
    return index
  }

  const slug = bbmodel.name ?? 'weapon'
  const rootNodes = outliner.map((node) =>
    emitGroup(node as ObjectEntry, [0, 0, 0]),
  )

  // Node names: root keeps the weapon slug, groups are prefixed for stable
  // lookups (`<slug>_<group>`). Proxy rig bones keep their raw bone names.
  for (const [groupUuid, nodeIndex] of nodeIndexByGroup) {
    const groupName = groupNameByUuid.get(groupUuid)
    if (groupUuid === rigRootUuid) nodes[nodeIndex]!.name = `${slug}_rig`
    else if (isRigGroup(groupUuid)) nodes[nodeIndex]!.name = groupName!
    else
      nodes[nodeIndex]!.name =
        groupName === slug ? slug : `${slug}_${groupName}`
  }

  // -------------------------------------------------------------------------
  // materials
  // -------------------------------------------------------------------------

  const materialNames = [
    ...new Set(meshes.flatMap((m) => m.primitives.map((p) => p.family))),
  ]
  const materialsJson = materialNames.map((name, index) => {
    const def = rules.materials?.[name] ?? { metallic: 0, roughness: 0.8 }
    const material = {
      pbrMetallicRoughness: {
        baseColorFactor: [1.0, 1.0, 1.0, 1.0],
        metallicFactor: def.metallic ?? 0,
        roughnessFactor: def.roughness ?? 0.8,
        baseColorTexture: { index: 0, texCoord: 0 },
      },
      emissiveFactor: def.emissive ?? [0.0, 0.0, 0.0],
      alphaMode: 'OPAQUE',
      doubleSided: false,
      name,
    }
    return { material, index }
  })

  // -------------------------------------------------------------------------
  // binary buffers
  // -------------------------------------------------------------------------

  const chunks: Uint8Array[] = [] // Buffer chunks appended in order
  let byteLength = 0
  const bufferViews: BufferView[] = []
  const accessors: Accessor[] = []

  function align4() {
    const pad = (4 - (byteLength % 4)) % 4
    if (pad > 0) {
      chunks.push(Buffer.alloc(pad))
      byteLength += pad
    }
  }

  function pushView(buffer: Buffer, target?: number) {
    align4()
    const view: BufferView = {
      buffer: 0,
      byteOffset: byteLength,
      byteLength: buffer.length,
    }
    if (target) view.target = target
    bufferViews.push(view)
    chunks.push(buffer)
    byteLength += buffer.length
    return bufferViews.length - 1
  }

  function addAccessor(
    array: Float32Array | Uint16Array | Uint32Array,
    type: 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4',
    componentType: number,
    target?: number,
  ) {
    const buffer = Buffer.from(array.buffer, array.byteOffset, array.byteLength)
    const view = pushView(buffer, target)
    const count = array.length / { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type]
    const accessor: Accessor = {
      bufferView: view,
      componentType,
      count,
      type,
    }
    if (type === 'VEC3' && target === 34962) {
      const min = [Infinity, Infinity, Infinity]
      const max = [-Infinity, -Infinity, -Infinity]
      for (let i = 0; i < array.length; i += 3) {
        for (let a = 0; a < 3; a += 1) {
          min[a] = Math.min(min[a]!, array[i + a]!)
          max[a] = Math.max(max[a]!, array[i + a]!)
        }
      }
      accessor.min = min
      accessor.max = max
    }
    accessors.push(accessor)
    return accessors.length - 1
  }

  const gltfMeshes: (GltfMesh & { primitives: { mode: number }[] })[] = []
  for (const mesh of meshes) {
    const primitives: (GltfMesh['primitives'][number] & { mode: number })[] = []
    for (const primitive of mesh.primitives) {
      const positionAccessor = addAccessor(
        new Float32Array(primitive.positions),
        'VEC3',
        5126,
        34962,
      )
      const normalAccessor = addAccessor(
        new Float32Array(primitive.normals),
        'VEC3',
        5126,
        34962,
      )
      const uvAccessor = addAccessor(
        new Float32Array(primitive.uvs),
        'VEC2',
        5126,
        34962,
      )
      const useShort = primitive.positions.length / 3 <= 65535
      const indices = useShort
        ? new Uint16Array(primitive.indices)
        : new Uint32Array(primitive.indices)
      const indexAccessor = addAccessor(
        indices,
        'SCALAR',
        useShort ? 5123 : 5125,
        34963,
      )
      primitives.push({
        attributes: {
          POSITION: positionAccessor,
          NORMAL: normalAccessor,
          TEXCOORD_0: uvAccessor,
        },
        indices: indexAccessor,
        material: materialNames.indexOf(primitive.family),
        mode: 4,
      })
    }
    gltfMeshes.push({ name: `${slug}_${mesh.groupName}`, primitives })
  }

  // -------------------------------------------------------------------------
  // animations
  // -------------------------------------------------------------------------

  const animations: GltfAnimation[] = []
  for (const animation of bbmodel.animations ?? []) {
    const samplers: GltfAnimation['samplers'] = []
    const channels: GltfAnimation['channels'] = []
    for (const [groupUuid, animator] of Object.entries(
      animation.animators ?? {},
    )) {
      const nodeIndex = nodeIndexByGroup.get(groupUuid)
      if (nodeIndex === undefined) continue
      const byChannel = new Map<string, BbKeyframe[]>()
      for (const keyframe of animator.keyframes ?? []) {
        if (!byChannel.has(keyframe.channel))
          byChannel.set(keyframe.channel, [])
        byChannel.get(keyframe.channel)!.push(keyframe)
      }
      for (const [channel, keyframes] of byChannel) {
        keyframes.sort((a, b) => a.time - b.time)
        const times = new Float32Array(keyframes.map((k) => k.time))
        const base = nodes[nodeIndex]?.translation ?? [0, 0, 0]
        let values: Float32Array
        let path: string
        if (channel === 'rotation') {
          path = 'rotation'
          values = new Float32Array(keyframes.length * 4)
          keyframes.forEach((k, i) => {
            const p = k.data_points![0]!
            const quat = eulerDegToQuat([Number(p.x), Number(p.y), Number(p.z)])
            values.set(quat, i * 4)
          })
        } else if (channel === 'position') {
          path = 'translation'
          values = new Float32Array(keyframes.length * 3)
          keyframes.forEach((k, i) => {
            const p = k.data_points![0]!
            values[i * 3] = base[0]! + Number(p.x)
            values[i * 3 + 1] = base[1]! + Number(p.y)
            values[i * 3 + 2] = base[2]! + Number(p.z)
          })
        } else {
          continue
        }
        const input = addAccessor(times, 'SCALAR', 5126)
        const output = addAccessor(
          values,
          path === 'rotation' ? 'VEC4' : 'VEC3',
          5126,
        )
        samplers.push({ input, output, interpolation: 'LINEAR' })
        channels.push({
          sampler: samplers.length - 1,
          target: { node: nodeIndex, path },
        })
      }
    }
    if (channels.length === 0) continue
    animations.push({ name: animation.name, channels, samplers })
  }

  // -------------------------------------------------------------------------
  // image + assemble
  // -------------------------------------------------------------------------

  const imageBufferView = pushView(atlasBytes, undefined)

  const json = {
    asset: {
      generator: 'pixel-siege-weapon-export',
      version: '2.0',
      extras: {
        weapon: slug,
        source: `public/assets/models/weapons/sources/${slug}.bbmodel`,
      },
    },
    samplers: [
      {
        magFilter: 9728,
        minFilter: 9728,
        wrapS: 33071,
        wrapT: 33071,
      },
    ],
    materials: materialsJson.map((entry) => entry.material),
    images: [
      { name: atlasName, mimeType: 'image/png', bufferView: imageBufferView },
    ],
    textures: [{ sampler: 0, source: 0 }],
    accessors,
    bufferViews,
    meshes: gltfMeshes,
    nodes,
    animations,
    scenes: [{ nodes: rootNodes }],
    scene: 0,
    buffers: [{ byteLength }],
  }

  const jsonBuffer = Buffer.from(JSON.stringify(json), 'utf8')
  const jsonPadded = Buffer.concat([
    jsonBuffer,
    Buffer.alloc((4 - (jsonBuffer.length % 4)) % 4, 0x20),
  ])
  const binBuffer = Buffer.concat(chunks)
  const binPadded = Buffer.concat([
    binBuffer,
    Buffer.alloc((4 - (binBuffer.length % 4)) % 4, 0),
  ])
  const header = Buffer.alloc(12)
  header.writeUInt32LE(0x46546c67, 0) // glTF
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(12 + 8 + jsonPadded.length + 8 + binPadded.length, 8)
  const jsonHeader = Buffer.alloc(8)
  jsonHeader.writeUInt32LE(jsonPadded.length, 0)
  jsonHeader.writeUInt32LE(0x4e4f534a, 4) // JSON
  const binHeader = Buffer.alloc(8)
  binHeader.writeUInt32LE(binPadded.length, 0)
  binHeader.writeUInt32LE(0x004e4942, 4) // BIN
  const glb = Buffer.concat([
    header,
    jsonHeader,
    jsonPadded,
    binHeader,
    binPadded,
  ])
  writeFileSync(output, glb)
  return { json, glb }
}

const args = parseArgs(process.argv.slice(2))
if (!args.source || !args.materials || !args.output) {
  console.error(
    'Usage: node tools/weapons/export-weapon-glb.ts --source <file.bbmodel> --materials <file.materials.json> --output <file.glb> [--atlas <file.png>]',
  )
  process.exit(1)
}
const result = exportWeaponGlb({
  source: args.source,
  materials: args.materials,
  atlas: args.atlas,
  output: args.output,
})
console.log(
  `Exported ${args.output}: ${result.json.nodes.length} nodes, ${result.json.meshes.length} meshes, ${result.json.materials.length} materials, ${result.json.animations.length} animations`,
)
