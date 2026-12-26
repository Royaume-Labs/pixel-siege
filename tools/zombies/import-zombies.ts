/*
 * Turns the Blockbench exports of the zombies into the models of the game, and
 * keeps only the clips their `ZombieSpec` plays.
 *
 *   node tools/zombies/import-zombies.ts <folder of zombie_* exports>
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { ZOMBIES, type ZombieSpec } from '../../src/game/data/zombies/index.ts'

/** Kinds whose export is not named after them. */
const FOLDERS: Readonly<Record<string, string>> = {
  blooming: 'floral',
  burnt: 'charred',
  cave: 'caveman',
  crawling: 'crawler',
  dark: 'shadow',
  fleshy: 'flesh',
  frozen: 'frost',
  'many-eyed': 'multi_eye',
  metamorph: 'shapeshifter',
  mycelium: 'mycelial',
  sandy: 'sand',
  skinned: 'flayed',
  slimy: 'mucus',
  smoking: 'smoky',
  stormy: 'storm',
  thorny: 'spiny',
  'thorny-plus': 'bramble',
  vegetal: 'plant',
}

interface Accessor {
  bufferView: number
  byteOffset?: number
}

interface Gltf {
  buffers: { uri?: string; byteLength: number }[]
  bufferViews: {
    buffer: number
    byteOffset?: number
    byteLength: number
    target?: number
  }[]
  accessors: Accessor[]
  meshes: {
    primitives: { attributes: Record<string, number>; indices?: number }[]
  }[]
  animations: {
    name: string
    samplers: { input: number; output: number; interpolation?: string }[]
    channels: unknown[]
  }[]
  images: { uri?: string; bufferView?: number; mimeType?: string }[]
  textures: { sampler?: number; source: number }[]
  materials: Record<string, unknown>[]
}

/** Moments of the fight that the classes of the bosses play. */
const SCENES: Readonly<Record<string, readonly string[]>> = {
  'zombie-king': [
    'intro_rise',
    'phase_enrage',
    'stunned_kneel',
    'summon_horde',
  ],
  'zombie-tiger': ['intro_rise'],
}

const decode = (uri: string) => Buffer.from(uri.split(',')[1]!, 'base64')

function clipsOf({ attacks, clips }: ZombieSpec) {
  return new Set([
    ...attacks.map(({ clip }) => clip),
    ...clips.move.map(({ clip }) => clip),
    ...clips.idle,
    ...clips.death,
    clips.headshot,
    ...(clips.crawl ? [clips.crawl] : []),
    ...(clips.dormant ? [clips.dormant] : []),
    clips.emerge ?? 'emerge_from_ground',
    clips.hit ?? 'hit_front',
  ])
}

function toGlb(gltf: Gltf, keep: ReadonlySet<string>, emissive?: Buffer) {
  const source = decode(gltf.buffers[0]!.uri!)
  const chunks: Buffer[] = []
  const views: Gltf['bufferViews'] = []
  let length = 0
  const addView = (data: Buffer, target?: number) => {
    const padding = (4 - (data.length % 4)) % 4
    views.push({
      buffer: 0,
      byteOffset: length,
      byteLength: data.length,
      ...(target ? { target } : {}),
    })
    chunks.push(data, Buffer.alloc(padding))
    length += data.length + padding
    return views.length - 1
  }

  // Each view of an export belongs to one accessor or is shared as a whole.
  const viewMap = new Map<number, number>()
  const accessors: Accessor[] = []
  const accessorMap = new Map<number, number>()
  const accessor = (index: number) => {
    const known = accessorMap.get(index)
    if (known !== undefined) return known
    const entry = gltf.accessors[index]!
    let view = viewMap.get(entry.bufferView)
    if (view === undefined) {
      const {
        byteOffset = 0,
        byteLength,
        target,
      } = gltf.bufferViews[entry.bufferView]!
      view = addView(
        source.subarray(byteOffset, byteOffset + byteLength),
        target,
      )
      viewMap.set(entry.bufferView, view)
    }
    accessors.push({ ...entry, bufferView: view })
    accessorMap.set(index, accessors.length - 1)
    return accessors.length - 1
  }

  for (const { primitives } of gltf.meshes) {
    for (const primitive of primitives) {
      for (const [name, index] of Object.entries(primitive.attributes)) {
        primitive.attributes[name] = accessor(index)
      }
      if (primitive.indices !== undefined) {
        primitive.indices = accessor(primitive.indices)
      }
    }
  }
  const animations = (gltf.animations ?? []).filter(({ name }) =>
    keep.has(name),
  )
  const missing = [...keep].filter(
    (name) => !animations.some((animation) => animation.name === name),
  )
  if (missing.length) throw new Error(`missing clips: ${missing.join(', ')}`)
  for (const { samplers } of animations) {
    for (const sampler of samplers) {
      sampler.input = accessor(sampler.input)
      sampler.output = accessor(sampler.output)
    }
  }

  if (emissive) {
    gltf.images.push({
      uri: `data:image/png;base64,${emissive.toString('base64')}`,
    })
    gltf.textures.push({
      ...gltf.textures[0],
      source: gltf.images.length - 1,
    })
    for (const material of gltf.materials) {
      material.emissiveTexture = { index: gltf.textures.length - 1 }
      material.emissiveFactor = [1, 1, 1]
    }
  }
  const images = gltf.images.map(({ uri }) => ({
    bufferView: addView(decode(uri!)),
    mimeType: 'image/png',
  }))

  const json = Buffer.from(
    JSON.stringify({
      ...gltf,
      accessors,
      animations,
      images,
      bufferViews: views,
      buffers: [{ byteLength: length }],
    }),
  )
  const text = Buffer.concat([
    json,
    Buffer.alloc((4 - (json.length % 4)) % 4, ' '),
  ])
  const header = Buffer.alloc(20)
  header.write('glTF', 0)
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(28 + text.length + length, 8)
  header.writeUInt32LE(text.length, 12)
  header.write('JSON', 16)
  const binary = Buffer.alloc(8)
  binary.writeUInt32LE(length, 0)
  binary.write('BIN\0', 4)
  return Buffer.concat([header, text, binary, ...chunks])
}

const roots = process.argv.slice(2)
if (!roots.length) throw new Error('usage: import-zombies.ts <folder>...')

const exportOf = (name: string) =>
  roots
    .map((root) => join(root, name, `${name}.gltf`))
    .find((file) => existsSync(file))

let total = 0
for (const [kind, spec] of Object.entries(ZOMBIES)) {
  const slug = kind.replace('zombie-', '')
  const name = `zombie_${FOLDERS[slug] ?? slug.replaceAll('-', '_')}`
  const file = exportOf(name)
  // The first four come from an earlier delivery, already in the game.
  if (!file) continue
  const glow = file.replace('.gltf', '_emissive.png')
  const glb = toGlb(
    JSON.parse(readFileSync(file, 'utf8')) as Gltf,
    new Set([...clipsOf(spec), ...(SCENES[kind] ?? [])]),
    existsSync(glow) ? readFileSync(glow) : undefined,
  )
  writeFileSync(`public/assets/models/enemies/${kind}.glb`, glb)
  total += glb.length
}
const throne = exportOf('boss_throne')
if (throne) {
  const glb = toGlb(JSON.parse(readFileSync(throne, 'utf8')) as Gltf, new Set())
  writeFileSync('public/assets/models/environment/boss-throne.glb', glb)
  total += glb.length
}
console.log(`${(total / 1e6).toFixed(1)} MB written`)
