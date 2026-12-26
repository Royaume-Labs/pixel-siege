#!/usr/bin/env node
/**
 * Packs the decor models of the kingdom into what the game loads: one texture
 * atlas, one binary of quads, and the catalogue of sizes the town plan reads.
 *
 * Usage: node tools/environment/import-kingdom-decor.ts <folder of lot_*>
 */
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import * as THREE from 'three'

import { decodePng, encodePng, type Image } from '../character/png.ts'

const OUT = 'public/assets/models/kingdom-decor'
const CATALOGUE = 'src/game/data/kingdom-decor.ts'
/** glTF units of the exports to metres: 18 Blockbench units are one. */
const METRES = 16 / 18
/** Stored positions are in half millimetres. */
const FIXED = 2000
const ATLAS_WIDTH = 4096
const PAD = 2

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

const source = process.argv[2]
if (!source || !existsSync(source)) {
  console.error('Usage: import-kingdom-decor.ts <folder of lot_*>')
  process.exit(1)
}

const models = readdirSync(source)
  .filter((lot) => lot.startsWith('lot'))
  .sort()
  .flatMap((lot) =>
    readdirSync(join(source, lot))
      .filter((name) => existsSync(join(source, lot, name, `${name}.gltf`)))
      .sort()
      .map((name) => {
        const base = join(source, lot, name, name)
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
        return { name, parts, image, w, h, x: 0, y: 0 }
      }),
  )

/* Shelves, the tallest first. */
let x = 0
let y = 0
let shelf = 0
for (const model of [...models].sort((a, b) => b.h - a.h || b.w - a.w)) {
  if (x + model.w + PAD * 2 > ATLAS_WIDTH) {
    y += shelf
    x = 0
    shelf = 0
  }
  model.x = x + PAD
  model.y = y + PAD
  x += model.w + PAD * 2
  shelf = Math.max(shelf, model.h + PAD * 2)
}
let height = 256
while (height < y + shelf) height *= 2
const atlas: Image = {
  width: ATLAS_WIDTH,
  height,
  data: new Uint8Array(ATLAS_WIDTH * height * 4),
}
const clamp = (v: number, max: number) => Math.max(0, Math.min(max - 1, v))
for (const { image, w, h, x, y } of models) {
  for (let row = -PAD; row < h + PAD; row++) {
    for (let col = -PAD; col < w + PAD; col++) {
      const from = (clamp(row, h) * image.width + clamp(col, w)) * 4
      atlas.data.set(
        image.data.subarray(from, from + 4),
        ((y + row) * ATLAS_WIDTH + x + col) * 4,
      )
    }
  }
}

/*
 * models.bin, per part: positions (int16 ×3), normals (int8 ×3), atlas
 * coordinates (uint16 ×2), then indices (uint16).
 */
const chunks: Buffer[] = []
let offset = 0
const push = (array: Int16Array | Int8Array | Uint16Array) => {
  const bytes = Buffer.from(array.buffer)
  const pad = (4 - (bytes.length % 4)) % 4
  chunks.push(bytes, Buffer.alloc(pad))
  offset += bytes.length + pad
}
const index = models.map(({ name, parts, image, x, y }) => {
  const entry: Record<string, [number, number, number]> = {}
  for (const [kind, { p, n, u, i }] of Object.entries(parts)) {
    if (!i.length) continue
    entry[kind] = [offset, p.length / 3, i.length]
    push(Int16Array.from(p, (v) => Math.round(v * FIXED)))
    push(Int8Array.from(n, (v) => Math.round(v * 127)))
    push(
      Uint16Array.from(u, (v, k) =>
        Math.round(
          (k % 2
            ? (y + v * image.height) / height
            : (x + v * image.width) / ATLAS_WIDTH) * 65535,
        ),
      ),
    )
    push(Uint16Array.from(i))
  }
  return [name, entry] as const
})

const round = (v: number) => Math.round(v * 100) / 100
const catalogue = models.map(({ name, parts }) => {
  const p = [...parts.solid.p, ...parts.glow.p]
  const axis = (a: number) => p.filter((_, k) => k % 3 === a)
  const [xs, ys, zs] = [axis(0), axis(1), axis(2)]
  const of = (list: number[], f: (...v: number[]) => number) =>
    round(f(...list))
  return `  ${name}: [${[
    of(xs, Math.min),
    of(xs, Math.max),
    of(ys, Math.max),
    of(zs, Math.min),
    of(zs, Math.max),
  ].join(', ')}],`
})

mkdirSync(OUT, { recursive: true })
writeFileSync(
  join(OUT, 'atlas.png'),
  encodePng(atlas.width, atlas.height, atlas.data),
)
writeFileSync(join(OUT, 'models.bin'), Buffer.concat(chunks))
writeFileSync(
  join(OUT, 'index.json'),
  `${JSON.stringify(Object.fromEntries(index))}\n`,
)
writeFileSync(
  CATALOGUE,
  `/*
 * Written by tools/environment/import-kingdom-decor.ts: the bounds of each
 * decor model, in metres, as [minx, maxx, height, minz, maxz]. It faces -z.
 */
export const DECOR = {
${catalogue.join('\n')}
} as const satisfies Record<string, DecorBounds>

export type DecorBounds = readonly [number, number, number, number, number]
export type DecorName = keyof typeof DECOR
`,
)
console.log(models.length, 'models, atlas', ATLAS_WIDTH, height, 'bin', offset)
