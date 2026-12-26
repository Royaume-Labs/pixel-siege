#!/usr/bin/env node
/**
 * Puts the voxel weapons of the kingdom (`kingdom/sources/*.bbmodel`) in the
 * hands of the existing rigs: each part of a rigged `.glb` takes the boxes of
 * the matching group, so the arms, the part nodes and the clips are kept.
 * Writes `public/assets/models/weapons/kingdom/<slug>.glb`.
 *
 * Usage: node tools/weapons/build-kingdom-weapons.ts
 */
import { readFileSync, writeFileSync } from 'node:fs'

const ROOT = 'public/assets/models/weapons'
/** How much of their own colour the weapon and the hands keep in the dark. */
const GLOW = 0.6

/** Source model of the kingdom behind each rigged weapon of the game. */
const WEAPONS: Readonly<Record<string, string>> = {
  pistol: 'glock-17',
  'compact-machine-gun': 'mp5',
  shotgun: 'spas-12',
  'assault-rifle': 'm4a1',
  'bolt-action-rifle': 'lr-308',
  'rocket-launcher': 'rpg-7',
  'energy-weapon': 'rayon-royal',
  'heavy-assault-rifle': 'ak-47',
  'battle-rifle': 'fal',
  'tactical-carbine': 'scar-h',
  'heavy-machine-gun': 'rpk',
  'high-rate-machine-gun': 'p90',
}

/** Drawn in the sources, left off the weapons: it stood out too much. */
const HIDDEN = 'crown-patch'

/** Groups that move with their own part; the others stay on the receiver. */
const PARTS: Readonly<Record<string, string>> = {
  magazine: 'magazine',
  rocket: 'magazine',
  trigger: 'trigger',
  muzzle: 'muzzle',
  slide: 'bolt',
  bolt: 'charging_handle',
  'cocking-handle': 'charging_handle',
}

type Vector = [number, number, number]
type Face = 'north' | 'south' | 'east' | 'west' | 'up' | 'down'

interface Cube {
  uuid: string
  from: Vector
  to: Vector
  origin: Vector
  rotation?: Vector
  faces: Record<Face, { uv: [number, number, number, number] }>
}

interface Group {
  uuid: string
  name?: string
  children: (string | Group)[]
}

interface Source {
  resolution: { width: number; height: number }
  elements: Cube[]
  groups?: { uuid: string; name: string }[]
  outliner: (string | Group)[]
  textures: { source: string }[]
}

interface Gltf {
  nodes: {
    name?: string
    mesh?: number
    skin?: number
    children?: number[]
    translation?: Vector
  }[]
  meshes: {
    name?: string
    primitives: {
      attributes: Record<string, number>
      indices: number
      material?: number
    }[]
  }[]
  accessors: {
    bufferView: number
    byteOffset?: number
    componentType: number
    count: number
    type: string
    min?: number[]
    max?: number[]
  }[]
  bufferViews: {
    buffer: number
    byteOffset?: number
    byteLength: number
    byteStride?: number
    target?: number
  }[]
  buffers: { byteLength: number }[]
  materials?: {
    name?: string
    pbrMetallicRoughness?: {
      baseColorTexture?: { index: number }
      metallicFactor?: number
      roughnessFactor?: number
    }
    emissiveTexture?: { index: number }
    emissiveFactor?: Vector
  }[]
  textures?: { source: number; sampler?: number }[]
  images?: { bufferView?: number; mimeType?: string }[]
  samplers?: object[]
  skins?: { inverseBindMatrices?: number }[]
  animations?: { samplers: { input: number; output: number }[] }[]
}

/** Corners of each face, as they are seen: top left, top right, and down. */
const FACES: Readonly<Record<Face, { normal: Vector; corners: string[] }>> = {
  north: { normal: [0, 0, -1], corners: ['110', '010', '100', '000'] },
  south: { normal: [0, 0, 1], corners: ['011', '111', '001', '101'] },
  east: { normal: [1, 0, 0], corners: ['111', '110', '101', '100'] },
  west: { normal: [-1, 0, 0], corners: ['010', '011', '000', '001'] },
  up: { normal: [0, 1, 0], corners: ['010', '110', '011', '111'] },
  down: { normal: [0, -1, 0], corners: ['001', '101', '000', '100'] },
}

/** Rotates around X, then Y, then Z, the order Blockbench applies. */
function rotate([x, y, z]: Vector, rotation: Vector = [0, 0, 0]): Vector {
  const [a, b, c] = rotation.map(
    (degrees) => (degrees * Math.PI) / 180,
  ) as Vector
  ;[y, z] = [
    y * Math.cos(a) - z * Math.sin(a),
    y * Math.sin(a) + z * Math.cos(a),
  ]
  ;[x, z] = [
    x * Math.cos(b) + z * Math.sin(b),
    z * Math.cos(b) - x * Math.sin(b),
  ]
  ;[x, y] = [
    x * Math.cos(c) - y * Math.sin(c),
    x * Math.sin(c) + y * Math.cos(c),
  ]
  return [x, y, z]
}

function readGlb(path: string) {
  const data = readFileSync(path)
  const length = data.readUInt32LE(12)
  const json = JSON.parse(data.toString('utf8', 20, 20 + length)) as Gltf
  return { json, binary: data.subarray(28 + length) }
}

function writeGlb(path: string, json: Gltf, binary: Buffer) {
  const text = Buffer.from(JSON.stringify(json))
  const head = Buffer.concat([
    text,
    Buffer.alloc((4 - (text.length % 4)) % 4, ' '),
  ])
  const chunk = (body: Buffer, type: number) => {
    const header = Buffer.alloc(8)
    header.writeUInt32LE(body.length, 0)
    header.writeUInt32LE(type, 4)
    return Buffer.concat([header, body])
  }
  const body = Buffer.concat([
    chunk(head, 0x4e4f534a),
    chunk(binary, 0x004e4942),
  ])
  const header = Buffer.alloc(12)
  header.writeUInt32LE(0x46546c67, 0)
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(12 + body.length, 8)
  writeFileSync(path, Buffer.concat([header, body]))
}

/** Cubes of each top group of a source, by group name. */
function groupsOf(source: Source): Map<string, Cube[]> {
  const cubes = new Map(source.elements.map((cube) => [cube.uuid, cube]))
  const names = new Map(source.groups?.map((group) => [group.uuid, group.name]))
  const groups = new Map<string, Cube[]>()
  const walk = (node: string | Group) => {
    if (typeof node === 'string') return
    const own = node.children.flatMap((child) =>
      typeof child === 'string' ? [cubes.get(child)!] : [],
    )
    if (own.length) groups.set(node.name ?? names.get(node.uuid)!, own)
    node.children.forEach(walk)
  }
  source.outliner.forEach(walk)
  return groups
}

/** Extent of `cubes` along one axis. */
const extent = (cubes: Cube[], axis: number) => {
  const low = Math.min(...cubes.map((cube) => cube.from[axis]!))
  const high = Math.max(...cubes.map((cube) => cube.to[axis]!))
  return { low, high, centre: (low + high) / 2 }
}

/** Triangles of `cubes`, scaled and moved into the frame of their part. */
function geometryOf(
  cubes: Cube[],
  { width, height }: Source['resolution'],
  place: (point: Vector) => Vector,
) {
  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (const cube of cubes) {
    for (const [name, { normal, corners }] of Object.entries(FACES)) {
      const first = positions.length / 3
      const [u0, v0, u1, v1] = cube.faces[name as Face].uv
      corners.forEach((corner, index) => {
        const local = [0, 1, 2].map(
          (axis) =>
            (corner[axis] === '1' ? cube.to : cube.from)[axis]! -
            cube.origin[axis]!,
        ) as Vector
        const turned = rotate(local, cube.rotation)
        positions.push(
          ...place(
            turned.map((value, axis) => value + cube.origin[axis]!) as Vector,
          ),
        )
        normals.push(...rotate(normal, cube.rotation))
        uvs.push((index % 2 ? u1 : u0) / width, (index < 2 ? v0 : v1) / height)
      })
      indices.push(first, first + 2, first + 1, first + 1, first + 2, first + 3)
    }
  }
  return { positions, normals, uvs, indices }
}

/** Drops what no mesh, skin, clip or image reads any more. */
function compact(json: Gltf, binary: Buffer): Buffer {
  const usedMeshes = [...new Set(json.nodes.flatMap((n) => n.mesh ?? []))]
  for (const node of json.nodes) {
    if (node.mesh !== undefined) node.mesh = usedMeshes.indexOf(node.mesh)
  }
  json.meshes = usedMeshes.map((index) => json.meshes[index]!)
  const accessorRefs: [Record<string, number>, string][] = []
  const ref = (owner: object, key: string) => {
    const record = owner as Record<string, number>
    if (record[key] !== undefined) accessorRefs.push([record, key])
  }
  for (const mesh of json.meshes) {
    for (const primitive of mesh.primitives) {
      ref(primitive, 'indices')
      for (const key in primitive.attributes) ref(primitive.attributes, key)
    }
  }
  json.skins?.forEach((skin) => ref(skin, 'inverseBindMatrices'))
  for (const animation of json.animations ?? []) {
    for (const sampler of animation.samplers) {
      ref(sampler, 'input')
      ref(sampler, 'output')
    }
  }
  const accessors = [...new Set(accessorRefs.map(([o, k]) => o[k]!))]
  for (const [owner, key] of accessorRefs) {
    owner[key] = accessors.indexOf(owner[key]!)
  }
  json.accessors = accessors.map((index) => json.accessors[index]!)
  const views = [
    ...new Set([
      ...json.accessors.map((accessor) => accessor.bufferView),
      ...(json.images ?? []).flatMap((image) => image.bufferView ?? []),
    ]),
  ]
  json.accessors.forEach((a) => (a.bufferView = views.indexOf(a.bufferView)))
  json.images?.forEach((image) => {
    if (image.bufferView !== undefined) {
      image.bufferView = views.indexOf(image.bufferView)
    }
  })
  const chunks: Buffer[] = []
  let offset = 0
  json.bufferViews = views.map((index) => {
    const view = json.bufferViews[index]!
    const start = view.byteOffset ?? 0
    const bytes = binary.subarray(start, start + view.byteLength)
    const padding = (4 - (bytes.length % 4)) % 4
    chunks.push(bytes, Buffer.alloc(padding))
    const moved = { ...view, byteOffset: offset }
    offset += bytes.length + padding
    return moved
  })
  json.buffers = [{ byteLength: offset }]
  return Buffer.concat(chunks)
}

function build(slug: string, model: string) {
  const source = JSON.parse(
    readFileSync(`${ROOT}/kingdom/sources/weapon-${model}.bbmodel`, 'utf8'),
  ) as Source
  const { json, binary } = readGlb(`${ROOT}/${slug}.glb`)
  const chunks: Buffer[] = [binary]
  let length = binary.length

  const addView = (bytes: Buffer, target?: number) => {
    const padding = Buffer.alloc((4 - (bytes.length % 4)) % 4)
    json.bufferViews.push({
      buffer: 0,
      byteOffset: length,
      byteLength: bytes.length,
      target,
    })
    chunks.push(bytes, padding)
    length += bytes.length + padding.length
    return json.bufferViews.length - 1
  }
  const addAccessor = (values: number[], type: 'VEC3' | 'VEC2' | 'SCALAR') => {
    const index = type === 'SCALAR'
    const size = { VEC3: 3, VEC2: 2, SCALAR: 1 }[type]
    const data = index ? new Uint16Array(values) : new Float32Array(values)
    const axes = Array.from({ length: size }, (_, axis) =>
      values.filter((_, at) => at % size === axis),
    )
    json.accessors.push({
      bufferView: addView(Buffer.from(data.buffer), index ? 34963 : 34962),
      componentType: index ? 5123 : 5126,
      count: values.length / size,
      type,
      min: axes.map((axis) => Math.fround(Math.min(...axis))),
      max: axes.map((axis) => Math.fround(Math.max(...axis))),
    })
    return json.accessors.length - 1
  }

  const texture = Buffer.from(
    source.textures[0]!.source.split(',')[1]!,
    'base64',
  )
  ;(json.images ??= []).push({
    bufferView: addView(texture),
    mimeType: 'image/png',
  })
  ;(json.samplers ??= []).push({ magFilter: 9728, minFilter: 9728 })
  ;(json.textures ??= []).push({
    source: json.images.length - 1,
    sampler: json.samplers.length - 1,
  })
  ;(json.materials ??= []).push({
    name: `kingdom-${model}`,
    pbrMetallicRoughness: {
      baseColorTexture: { index: json.textures.length - 1 },
      metallicFactor: 0.15,
      roughnessFactor: 0.75,
    },
  })
  const material = json.materials.length - 1

  const receiver = json.nodes.findIndex((n) => n.name === `${slug}_receiver`)
  const weapon = json.nodes.find((n) => n.children?.includes(receiver))!
  // Every part under the weapon, with its place in the weapon's frame.
  const parts = new Map<string, { node: Gltf['nodes'][number]; at: Vector }>()
  const visit = (index: number, parent: Vector) => {
    const node = json.nodes[index]!
    const at = parent.map(
      (value, axis) => value + (node.translation?.[axis] ?? 0),
    ) as Vector
    if (node.name?.startsWith(`${slug}_`)) {
      parts.set(node.name.slice(slug.length + 1), { node, at })
    }
    node.children?.forEach((child) => visit(child, at))
  }
  weapon.children!.forEach((child) => visit(child, [0, 0, 0]))

  /** Bounds of the rigged weapon, casing aside, in its own frame. */
  const bounds = [1, 2].map(() => ({ low: Infinity, high: -Infinity }))
  let trigger: Vector | null = null
  for (const [name, { node, at }] of parts) {
    if (node.mesh === undefined || name === 'ejected_casing') continue
    for (const primitive of json.meshes[node.mesh]!.primitives) {
      const { min, max } = json.accessors[primitive.attributes['POSITION']!]!
      bounds.forEach((bound, index) => {
        const axis = index + 1
        bound.low = Math.min(bound.low, min![axis]! + at[axis]!)
        bound.high = Math.max(bound.high, max![axis]! + at[axis]!)
      })
      if (name === 'trigger') {
        trigger = [0, 1, 2].map(
          (axis) => at[axis]! + (min![axis]! + max![axis]!) / 2,
        ) as Vector
      }
    }
  }

  const groups = groupsOf(source)
  const all = [...groups.values()].flat()
  const [vertical, along] = bounds as [(typeof bounds)[0], (typeof bounds)[0]]
  const length2 = extent(all, 2)
  const scale = (along.high - along.low) / (length2.high - length2.low)
  // The hand is on the trigger: both weapons meet there.
  const finger = groups.get('trigger')
  const offset: Vector =
    trigger && finger
      ? [
          0,
          trigger[1] - scale * extent(finger, 1).centre,
          trigger[2] - scale * extent(finger, 2).centre,
        ]
      : [
          0,
          vertical.high - scale * extent(all, 1).high,
          along.high - scale * length2.high,
        ]

  const boxes = new Map<string, Cube[]>()
  for (const [group, cubes] of groups) {
    if (group === HIDDEN) continue
    const wanted = PARTS[group]
    const part = wanted && parts.has(wanted) ? wanted : 'receiver'
    boxes.set(part, [...(boxes.get(part) ?? []), ...cubes])
  }

  for (const [name, { node, at }] of parts) {
    if (name === 'ejected_casing') continue
    delete node.mesh
    const cubes = boxes.get(name)
    if (!cubes) continue
    const geometry = geometryOf(
      cubes,
      source.resolution,
      (point) =>
        point.map(
          (value, axis) => value * scale + offset[axis]! - at[axis]!,
        ) as Vector,
    )
    json.meshes.push({
      name: `${slug}_${name}`,
      primitives: [
        {
          attributes: {
            POSITION: addAccessor(geometry.positions, 'VEC3'),
            NORMAL: addAccessor(geometry.normals, 'VEC3'),
            TEXCOORD_0: addAccessor(geometry.uvs, 'VEC2'),
          },
          indices: addAccessor(geometry.indices, 'SCALAR'),
          material,
        },
      ],
    })
    node.mesh = json.meshes.length - 1
  }

  // Held against a dusk sky, unlit faces would be black shapes.
  for (const entry of json.materials) {
    const { pbrMetallicRoughness: pbr } = entry
    if (!pbr?.baseColorTexture) continue
    entry.emissiveTexture = pbr.baseColorTexture
    entry.emissiveFactor = [GLOW, GLOW, GLOW]
  }

  json.buffers = [{ byteLength: length }]
  writeGlb(
    `${ROOT}/kingdom/${slug}.glb`,
    json,
    compact(json, Buffer.concat(chunks)),
  )
}

for (const [slug, model] of Object.entries(WEAPONS)) build(slug, model)
