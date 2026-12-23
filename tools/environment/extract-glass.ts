#!/usr/bin/env node
// Writes the glass of every environment model the game places into
// `src/game/data/model-glass.json`: model bounds and pane boxes, in metres,
// read from the Blockbench sources. A cube is glass when its name says so,
// when its atlas swatch has the glass tint (car cabins, shelter walls), or
// when it belongs to a part that shines (`data/light-sources.ts`): bulbs,
// screens, signs. `glass-overrides/*.json` corrects single models:
// `{ "<category>/<slug>": { "add": [part], "remove": [part] } }`, where a
// part is a Blockbench group or cube name without its number.
//
// Usage: node tools/environment/extract-glass.ts

import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inflateSync } from 'node:zlib'
import type { BbCube, BbGroup, BbTexture } from '../character/glb-common.ts'

/** An outliner node; recent sources keep group names in `groups`. */
type Node = string | { uuid: string; name?: string; children?: Node[] }

/** The parts of an environment `.bbmodel` read here. */
interface Source {
  resolution?: { width: number }
  groups?: BbGroup[]
  outliner?: Node[]
  elements: BbCube[]
  textures: (BbTexture & { source: string })[]
}

interface Corrections {
  add?: string[]
  remove?: string[]
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const MODELS = join(ROOT, 'public', 'assets', 'models', 'environment')
const OUTPUT = join(ROOT, 'src', 'game', 'data', 'model-glass.json')
const OVERRIDES = join(ROOT, 'tools', 'environment', 'glass-overrides')
const UNITS_PER_METER = 16
/** Flames and molten rock shine but do not break. */
const NOT_GLASS = new Set(['fire', 'lava', 'candle'])

const base = (name: string) => name.replace(/[-_ ]?\d+$/, '')

/** Names of the groups each cube of a model sits in. */
function groupsOf(model: Source) {
  const names = new Map(model.groups?.map((group) => [group.uuid, group.name]))
  const found = new Map<string, string[]>()
  const walk = (node: Node, above: string[]): unknown => {
    if (typeof node === 'string') return found.set(node, above)
    const own = [...above, base(node.name ?? names.get(node.uuid) ?? '')]
    for (const child of node.children ?? []) walk(child, own)
  }
  for (const node of model.outliner ?? []) walk(node, [])
  return found
}

/** `lamps` of each light source, read from the generated data module. */
function shiningParts() {
  const module = readFileSync(
    join(ROOT, 'src', 'game', 'data', 'light-sources.ts'),
    'utf8',
  )
  const parts = new Map<string, string[]>()
  const entry =
    /'(\d\d-[^']+)': source\(\s*'(\w+)',\s*\[[^\]]*\],\s*\[([^\]]*)\]/g
  for (const [, id, kind, lamps] of module.matchAll(entry)) {
    if (NOT_GLASS.has(kind!)) continue
    parts.set(
      id!,
      [...lamps!.matchAll(/'([^']+)'/g)].map((match) => match[1]!),
    )
  }
  return parts
}

const SHINING = shiningParts()
const CORRECTIONS: Record<string, Corrections> = Object.assign(
  {},
  ...readdirSync(OVERRIDES)
    .filter((file) => file.endsWith('.json'))
    .map((file) => JSON.parse(String(readFileSync(join(OVERRIDES, file))))),
)
const GLASS_NAME = /glass|pane(?!l)|glow|^lights_|^lamp_/

function decodePng(buffer: Buffer) {
  let offset = 8
  let width = 0
  let height = 0
  let colorType = 6
  let palette: Buffer | null = null
  const idat: Buffer[] = []
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.toString('ascii', offset + 4, offset + 8)
    const data = buffer.subarray(offset + 8, offset + 8 + length)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      colorType = data[9]!
    } else if (type === 'PLTE') palette = data
    else if (type === 'IDAT') idat.push(data)
    offset += length + 12
  }
  const channels = ({ 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 } as Record<number, number>)[
    colorType
  ]!
  const stride = width * channels
  const raw = inflateSync(Buffer.concat(idat))
  const pixels = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)]!
    for (let x = 0; x < stride; x += 1) {
      const a = x >= channels ? pixels[y * stride + x - channels]! : 0
      const b = y ? pixels[(y - 1) * stride + x]! : 0
      const c =
        y && x >= channels ? pixels[(y - 1) * stride + x - channels]! : 0
      const p = a + b - c
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)]
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      const predicted = [0, a, b, (a + b) >> 1, paeth][filter]!
      pixels[y * stride + x] =
        (raw[y * (stride + 1) + 1 + x]! + predicted) & 255
    }
  }
  return {
    width,
    colorAt(x: number, y: number): [number, number, number] {
      const i = y * stride + x * channels
      const at = colorType === 3 ? pixels[i]! * 3 : i
      const source = colorType === 3 ? palette! : pixels
      return [source[at]!, source[at + 1]!, source[at + 2]!]
    },
  }
}

/** Dark teal of the glass swatches. */
const tinted = ([r, g, b]: [number, number, number]) =>
  r <= 60 && g - r >= 18 && b - g >= 6 && b <= 100

function glassOf(id: string) {
  const [category, slug] = id.split('/') as [string, string]
  const file = join(MODELS, category, 'sources', `${slug}.bbmodel`)
  const model = JSON.parse(String(readFileSync(file))) as Source
  const atlas = decodePng(
    Buffer.from(model.textures[0]!.source.split(',')[1]!, 'base64'),
  )
  const scale = atlas.width / (model.resolution?.width ?? atlas.width)
  const metres = (value: number) =>
    Math.round((value / UNITS_PER_METER) * 1000) / 1000
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  const glass: number[][] = []
  const groups = groupsOf(model)
  const { add = [], remove = [] } = CORRECTIONS[id] ?? {}
  const shines = [...(SHINING.get(id) ?? []), ...add]
  for (const cube of model.elements) {
    for (let axis = 0; axis < 3; axis += 1) {
      min[axis] = Math.min(min[axis]!, cube.from[axis]!)
      max[axis] = Math.max(max[axis]!, cube.to[axis]!)
    }
    // Every environment cube has a textured north or east face.
    const face = cube.faces.north ?? cube.faces.east
    const [u1, v1, u2, v2] = face!.uv as [number, number, number, number]
    const color = atlas.colorAt(
      Math.floor(((u1 + u2) / 2) * scale),
      Math.floor(((v1 + v2) / 2) * scale),
    )
    // Furniture has teal books and fabric: only its named glass counts.
    const swatch = category !== '13-furniture' && tinted(color)
    const names = [base(cube.name), ...(groups.get(cube.uuid) ?? [])]
    const listed = (list: string[]) => names.some((name) => list.includes(name))
    if (listed(remove)) continue
    if (listed(shines) || GLASS_NAME.test(cube.name) || swatch) {
      glass.push([...cube.from, ...cube.to].map(metres))
    }
  }
  return { bounds: [...min, ...max].map(metres), glass }
}

// The models the game can place: every slug `environment-models.ts` names.
const mapping = readFileSync(
  join(ROOT, 'src', 'game', 'render', 'environment-models.ts'),
  'utf8',
)
const manifest: unknown = JSON.parse(
  String(readFileSync(join(MODELS, 'manifest.json'))),
)
const ids = JSON.stringify(manifest).match(
  /\d\d-[a-z-]+\/[a-z0-9-]+(?=\.glb)/g,
)!
const used = [...new Set(ids)]
  .filter((id) => new RegExp(`['/}]${id.split('/')[1]}['\`]`).test(mapping))
  .sort()

const table: Record<string, ReturnType<typeof glassOf>> = {}
for (const id of used) {
  const entry = glassOf(id)
  if (entry.glass.length) table[id] = entry
}
writeFileSync(OUTPUT, `${JSON.stringify(table)}\n`)
console.log(
  `${Object.keys(table).length}/${used.length} models with glass`,
  Object.entries(table)
    .map(([id, entry]) => `${id.split('/')[1]}:${entry.glass.length}`)
    .join(' '),
)
