#!/usr/bin/env node
/**
 * Packs the owner's map of the kingdom into what the game loads: the models it
 * places on a few atlas pages and one gzipped binary, and the plan itself.
 *
 * Usage: node tools/environment/import-kingdom-map.ts <map folder> <decor folder>
 */
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import * as THREE from 'three'

import { decodePng, encodePng, type Image } from '../character/png.ts'

const OUT = 'public/assets/models/kingdom-town'
const PLAN = 'src/game/data/kingdom-map.ts'
/** glTF units of the exports to metres: 18 Blockbench units are one. */
const METRES = 16 / 18
/** Stored positions are in steps of 2 mm. */
const FIXED = 500
const PAGE = 4096
const PAD = 2
/** The soldier's look: mottled blocks of this many texels, about 8 cm. */
const BLOCK = 3
/** How far a block can be lighter or darker than its surface. */
const MOTTLE = 0.11
/** Texels this close to their block are its grain, not a joint or a detail. */
const GRAIN = 24

interface Gltf {
  nodes: {
    mesh?: number
    children?: number[]
    translation?: [number, number, number]
    rotation?: [number, number, number, number]
    scale?: [number, number, number]
  }[]
  scenes: { nodes: number[] }[]
  meshes: {
    primitives: {
      attributes: { POSITION: number; NORMAL: number; TEXCOORD_0: number }
      indices: number
      material: number
    }[]
  }[]
  materials: { name?: string }[]
  accessors: {
    bufferView: number
    byteOffset?: number
    componentType: number
    count: number
    type: string
  }[]
  bufferViews: { byteOffset?: number; byteStride?: number }[]
  buffers: { uri: string }[]
}

interface Part {
  p: number[]
  n: number[]
  u: number[]
  i: number[]
}

function read(gltf: Gltf, bin: Buffer, index: number): number[] {
  const accessor = gltf.accessors[index]!
  const view = gltf.bufferViews[accessor.bufferView]!
  const size = { SCALAR: 1, VEC2: 2, VEC3: 3 }[accessor.type]!
  const [bytes, get] =
    accessor.componentType === 5126
      ? [4, (at: number) => bin.readFloatLE(at)]
      : accessor.componentType === 5125
        ? [4, (at: number) => bin.readUInt32LE(at)]
        : [2, (at: number) => bin.readUInt16LE(at)]
  const stride = view.byteStride ?? size * bytes
  const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
  return Array.from({ length: accessor.count * size }, (_, k) =>
    get(start + Math.floor(k / size) * stride + (k % size) * bytes),
  )
}

function parse(file: string) {
  const gltf = JSON.parse(readFileSync(file, 'utf8')) as Gltf
  const bin = Buffer.from(gltf.buffers[0]!.uri.split(',')[1]!, 'base64')
  const parts: Record<'solid' | 'glow', Part> = {
    solid: { p: [], n: [], u: [], i: [] },
    glow: { p: [], n: [], u: [], i: [] },
  }
  const walk = (index: number, parent: THREE.Matrix4) => {
    const node = gltf.nodes[index]!
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(...(node.translation ?? [0, 0, 0])),
      new THREE.Quaternion(...(node.rotation ?? [0, 0, 0, 1])),
      new THREE.Vector3(...(node.scale ?? [1, 1, 1])),
    )
    matrix.premultiply(parent)
    const normal = new THREE.Matrix3().getNormalMatrix(matrix)
    const v = new THREE.Vector3()
    for (const primitive of node.mesh === undefined
      ? []
      : gltf.meshes[node.mesh]!.primitives) {
      const glow = gltf.materials[primitive.material]!.name === 'glow'
      const part = parts[glow ? 'glow' : 'solid']
      const base = part.p.length / 3
      const p = read(gltf, bin, primitive.attributes.POSITION)
      const n = read(gltf, bin, primitive.attributes.NORMAL)
      for (let k = 0; k < p.length; k += 3) {
        v.set(p[k]!, p[k + 1]!, p[k + 2]!).applyMatrix4(matrix)
        part.p.push(v.x * METRES, v.y * METRES, v.z * METRES)
        v.set(n[k]!, n[k + 1]!, n[k + 2]!)
          .applyMatrix3(normal)
          .normalize()
        part.n.push(v.x, v.y, v.z)
      }
      part.u.push(...read(gltf, bin, primitive.attributes.TEXCOORD_0))
      part.i.push(...read(gltf, bin, primitive.indices).map((i) => i + base))
    }
    for (const child of node.children ?? []) walk(child, matrix)
  }
  for (const node of gltf.scenes[0]!.nodes) walk(node, new THREE.Matrix4())
  return parts
}

const [mapFolder, decorFolder] = process.argv.slice(2)
if (!mapFolder || !decorFolder) {
  console.error('Usage: import-kingdom-map.ts <map folder> <decor folder>')
  process.exit(1)
}

interface Placement {
  model: string
  x: number
  z: number
  rot: number
  scale?: number
  y?: number
  back?: boolean
}

const map = JSON.parse(readFileSync(join(mapFolder, 'map.json'), 'utf8')) as {
  spawn: { x: number; z: number }
  zones: { name: string; rect: number[] }[]
  roads: { rect: number[]; surface: string }[]
  placements: Placement[]
}

/** Where each model is exported, by its name. */
const folders = new Map<string, string>()
for (const root of [decorFolder, join(mapFolder, 'kit')]) {
  for (const group of readdirSync(root, { withFileTypes: true })) {
    if (!group.isDirectory()) continue
    for (const name of readdirSync(join(root, group.name))) {
      const base = join(root, group.name, name, name)
      if (existsSync(`${base}.gltf`)) folders.set(name, base)
    }
  }
}

/* Every decor model is packed too: the game dresses the streets with them. */
const decor = readdirSync(decorFolder, { withFileTypes: true })
  .filter((group) => group.isDirectory())
  .flatMap((group) => readdirSync(join(decorFolder, group.name)))
  .filter((name) => folders.has(name))
const names = [
  ...new Set([...map.placements.map((p) => p.model), ...decor]),
].sort()
const models = names.map((name) => {
  const base = folders.get(name)
  if (!base) throw new Error(`No model for ${name}`)
  const parts = parse(`${base}.gltf`)
  const image = decodePng(readFileSync(`${base}.png`))
  // Only the painted part of the sheet goes into the atlas.
  let w = 1
  let h = 1
  for (const { u } of Object.values(parts)) {
    for (let k = 0; k < u.length; k += 2) {
      w = Math.max(w, Math.ceil(u[k]! * image.width - 0.01))
      h = Math.max(h, Math.ceil(u[k + 1]! * image.height - 0.01))
    }
  }
  return { name, parts, image, w, h, x: 0, y: 0, page: 0 }
})

/** A number in [-1, 1] that only depends on where the block is. */
function jitter(x: number, y: number) {
  const h = Math.imul(x * 374761393 + y * 668265263, 1274126177)
  return ((h >>> 16) / 0xffff) * 2 - 1
}

/** Repaints the fine grain of a sheet as the soldier's big pixels. */
function mottle({ width, height, data }: Image, seed: number) {
  for (let by = 0; by < height; by += BLOCK) {
    for (let bx = 0; bx < width; bx += BLOCK) {
      const texels: number[] = []
      for (let y = by; y < Math.min(by + BLOCK, height); y++) {
        for (let x = bx; x < Math.min(bx + BLOCK, width); x++) {
          texels.push((y * width + x) * 4)
        }
      }
      const mid = [0, 1, 2].map(
        (c) =>
          texels.map((at) => data[at + c]!).sort((a, b) => a - b)[
            texels.length >> 1
          ]!,
      )
      const factor = 1 + jitter(bx + seed, by) * MOTTLE
      for (const at of texels) {
        const grain = mid.every((v, c) => Math.abs(data[at + c]! - v) < GRAIN)
        for (let c = 0; c < 3; c++) {
          const from = grain ? mid[c]! : data[at + c]!
          data[at + c] = Math.min(255, Math.round(from * factor))
        }
      }
    }
  }
}

models.forEach(({ image }, n) => mottle(image, n * 977))

/* Shelves, the tallest first, over as many pages as needed. */
let x = 0
let y = 0
let shelf = 0
let page = 0
for (const model of [...models].sort((a, b) => b.h - a.h || b.w - a.w)) {
  if (x + model.w + PAD * 2 > PAGE) {
    y += shelf
    x = 0
    shelf = 0
  }
  if (y + model.h + PAD * 2 > PAGE) {
    page++
    x = 0
    y = 0
    shelf = 0
  }
  model.page = page
  model.x = x + PAD
  model.y = y + PAD
  x += model.w + PAD * 2
  shelf = Math.max(shelf, model.h + PAD * 2)
}
const pages: Image[] = Array.from({ length: page + 1 }, () => ({
  width: PAGE,
  height: PAGE,
  data: new Uint8Array(PAGE * PAGE * 4),
}))
const clamp = (v: number, max: number) => Math.max(0, Math.min(max - 1, v))
for (const { image, w, h, x, y, page } of models) {
  for (let row = -PAD; row < h + PAD; row++) {
    for (let col = -PAD; col < w + PAD; col++) {
      const from = (clamp(row, h) * image.width + clamp(col, w)) * 4
      pages[page]!.data.set(
        image.data.subarray(from, from + 4),
        ((y + row) * PAGE + x + col) * 4,
      )
    }
  }
}

/** Mean colour of the faces that look up, or sideways: the far shape of a model. */
function colour(parts: ReturnType<typeof parse>, image: Image, up: boolean) {
  const { p, n, u, i } = parts.solid
  const sum = [0, 0, 0]
  let total = 0
  for (let k = 0; k < i.length; k += 3) {
    const [a, b, c] = [i[k]!, i[k + 1]!, i[k + 2]!]
    if (n[a * 3 + 1]! > 0.3 !== up || n[a * 3 + 1]! < -0.3) continue
    const edge = (to: number) =>
      new THREE.Vector3(
        p[to * 3]! - p[a * 3]!,
        p[to * 3 + 1]! - p[a * 3 + 1]!,
        p[to * 3 + 2]! - p[a * 3 + 2]!,
      )
    const area = edge(b).cross(edge(c)).length()
    const mid = (axis: number) =>
      (u[a * 2 + axis]! + u[b * 2 + axis]! + u[c * 2 + axis]!) / 3
    const at =
      (Math.floor(mid(1) * image.height) * image.width +
        Math.floor(mid(0) * image.width)) *
      4
    for (let channel = 0; channel < 3; channel++) {
      sum[channel]! += image.data[at + channel]! * area
    }
    total += area
  }
  const [r, g, b] = sum.map((v) => Math.round(v / (total || 1)))
  return (r! << 16) | (g! << 8) | b!
}

/*
 * models.pack, gzipped. Per part: positions (int16 ×3), normals (int8 ×3),
 * atlas coordinates (uint16 ×2), then indices (uint16, or uint32 for the big).
 */
const chunks: Buffer[] = []
let offset = 0
const push = (array: Int16Array | Int8Array | Uint16Array | Uint32Array) => {
  const bytes = Buffer.from(array.buffer)
  const pad = (4 - (bytes.length % 4)) % 4
  chunks.push(bytes, Buffer.alloc(pad))
  offset += bytes.length + pad
}
const index = models.map(({ name, parts, image, x, y, page }) => {
  const entry: Record<string, [number, number, number]> = {}
  for (const [kind, { p, n, u, i }] of Object.entries(parts)) {
    if (!i.length) continue
    entry[kind] = [offset, p.length / 3, i.length]
    push(Int16Array.from(p, (v) => Math.round(v * FIXED)))
    push(Int8Array.from(n, (v) => Math.round(v * 127)))
    push(
      Uint16Array.from(u, (v, k) =>
        Math.round(
          ((k % 2 ? y + v * image.height : x + v * image.width) / PAGE) * 65535,
        ),
      ),
    )
    push(p.length / 3 > 65536 ? Uint32Array.from(i) : Uint16Array.from(i))
  }
  return [
    name,
    {
      ...entry,
      page,
      roof: colour(parts, image, true),
      wall: colour(parts, image, false),
    },
  ] as const
})

const round = (v: number) => Math.round(v * 100) / 100
const bounds = models.map(({ name, parts }) => {
  const p = [...parts.solid.p, ...parts.glow.p]
  const box = new THREE.Box3()
  const v = new THREE.Vector3()
  for (let k = 0; k < p.length; k += 3) {
    box.expandByPoint(v.set(p[k]!, p[k + 1]!, p[k + 2]!))
  }
  const list = [box.min.x, box.max.x, box.max.y, box.min.z, box.max.z]
  return `  ${/^[a-z_][a-z0-9_]*$/i.test(name) ? name : `'${name}'`}: [${list.map(round).join(', ')}],`
})

/* One placement: model, x and z in decimetres, quarter turns, scale, y, back. */
const placements = map.placements
  .map((p) =>
    [
      names.indexOf(p.model),
      Math.round(p.x * 10),
      Math.round(p.z * 10),
      (((p.rot / 90) % 4) + 4) % 4,
      Math.round((p.scale ?? 1) * 100),
      Math.round((p.y ?? 0) * 10),
      p.back ? 1 : 0,
    ].join(' '),
  )
  .join(',')
const roads = map.roads
  .map((r) => [...r.rect, r.surface === 'dirt' ? 1 : 0].join(' '))
  .join(',')

mkdirSync(OUT, { recursive: true })
pages.forEach((image, n) => {
  writeFileSync(
    join(OUT, `atlas-${n}.png`),
    encodePng(image.width, image.height, image.data),
  )
})
writeFileSync(join(OUT, 'models.pack'), gzipSync(Buffer.concat(chunks)))
writeFileSync(
  join(OUT, 'index.json'),
  `${JSON.stringify({ pages: pages.length, models: Object.fromEntries(index) })}\n`,
)
writeFileSync(
  PLAN,
  `/*
 * Written by tools/environment/import-kingdom-map.ts from the owner's map.
 */

/** Bounds of each model in metres, [minx, maxx, height, minz, maxz]; it faces -z. */
export const MODELS = {
${bounds.join('\n')}
} as const satisfies Record<string, ModelBounds>

export type ModelBounds = readonly [number, number, number, number, number]
export type ModelName = keyof typeof MODELS

export const SPAWN_AT = ${JSON.stringify(map.spawn)}

export const ZONES: readonly { name: string; rect: readonly number[] }[] =
  ${JSON.stringify(map.zones)}

/** "model x z turn scale y back", positions in decimetres. */
export const PLACEMENTS: string = '${placements}'

/** "x0 z0 x1 z1 dirt", in metres. */
export const ROADS: string = '${roads}'
`,
)
console.log(names.length, 'models,', pages.length, 'pages,', offset, 'bytes')
