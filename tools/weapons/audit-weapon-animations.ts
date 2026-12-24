/**
 * Weapon animation audit.
 *
 * Machine-checkable part of the weapon animation specification
 * (`docs/weapons-catalogue.md`, character-rig animations): for each rigged
 * weapon `.glb` it checks the clip set, the loop closure, the clip durations,
 * the first/third person coherence of the weapon pieces and that a weapon
 * piece never animates during a clip where the weapon is simply carried.
 *
 * Hand-contact and piece-amplitude judgement stay a human/exporter check:
 * `export-weapon-rigged-glb.ts` reports the left-arm reach warnings.
 */

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

interface Gltf {
  nodes: { name?: string }[]
  animations?: {
    name: string
    channels: {
      sampler: number
      target: { node: number; path: string }
    }[]
    samplers: { input: number; output: number }[]
  }[]
  accessors: {
    bufferView: number
    byteOffset?: number
    componentType: number
    count: number
    type: string
  }[]
  bufferViews: { byteOffset?: number; byteStride?: number }[]
}

/** A decoded accessor: one number per key, or one tuple per key. */
type Value = number | number[]

interface Track {
  times: number[]
  values: Value[]
}

type Tracks = Map<string, Record<string, Track>>

export interface WeaponAudit {
  slug: string
  errors: string[]
  durations: Record<string, number>
  movers: Record<string, Record<string, number>>
}

type Reader =
  | 'readInt8'
  | 'readUInt8'
  | 'readInt16LE'
  | 'readUInt16LE'
  | 'readUInt32LE'
  | 'readFloatLE'

const CLIPS = [
  'idle',
  'run',
  'sprint',
  'crouch',
  'ads',
  'fire',
  'reload',
  'inspect',
  'equip',
  'unequip',
  'jump',
  'fall',
]

/** Charged throw clips, only carried by thrown weapons. */
const THROW_CLIPS = [
  'throw_ready',
  'throw_hold',
  'throw_release',
  'lob_ready',
  'lob_hold',
  'lob_release',
]

const LOOP_CLIPS = new Set([
  'idle',
  'run',
  'sprint',
  'crouch',
  'ads',
  'throw_hold',
  'lob_hold',
])
const STATIC_CLIPS = new Set([
  'idle',
  'run',
  'sprint',
  'crouch',
  'ads',
  'jump',
  'fall',
  'unequip',
])

const RIG_BONE =
  /^(root|hips|spine|chest|neck|head|attach_|shoulder_|arm_upper|arm_lower|hand_|fingers_|f_|thumb_|weapon_grip|weapon_trigger)/

const EPSILON = 1e-4

const COMPONENTS: Record<string, number> = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
  MAT4: 16,
}

const TYPES: Record<number, [Reader, number]> = {
  5120: ['readInt8', 1],
  5121: ['readUInt8', 1],
  5122: ['readInt16LE', 2],
  5123: ['readUInt16LE', 2],
  5125: ['readUInt32LE', 4],
  5126: ['readFloatLE', 4],
}

/** Parse a binary glTF container into its JSON chunk and binary chunk. */
export function parseGlb(buffer: Buffer) {
  if (buffer.readUInt32LE(0) !== 0x46546c67) {
    throw new Error('Not a GLB file')
  }
  let offset = 12
  let json: Gltf | null = null
  let bin: Buffer | null = null
  while (offset < buffer.length) {
    const length = buffer.readUInt32LE(offset)
    const type = buffer.readUInt32LE(offset + 4)
    const chunk = buffer.subarray(offset + 8, offset + 8 + length)
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString('utf8')) as Gltf
    else bin = chunk
    offset += 8 + length
  }
  if (!json || !bin) throw new Error('Incomplete GLB file')
  return { json, bin }
}

function readAccessor(json: Gltf, bin: Buffer, index: number): Value[] {
  const accessor = json.accessors[index]!
  const view = json.bufferViews[accessor.bufferView]!
  const [reader, size] = TYPES[accessor.componentType]!
  const components = COMPONENTS[accessor.type]!
  const stride = view.byteStride || size * components
  const start = (view.byteOffset || 0) + (accessor.byteOffset || 0)
  const out: Value[] = []
  for (let i = 0; i < accessor.count; i += 1) {
    const base = start + i * stride
    const row: number[] = []
    for (let c = 0; c < components; c += 1) {
      row.push(bin[reader](base + c * size))
    }
    out.push(components === 1 ? row[0]! : row)
  }
  return out
}

// Both values come from the same accessor layout.
function valueDelta(a: Value, b: Value) {
  if (Array.isArray(a)) {
    let max = 0
    for (let i = 0; i < a.length; i += 1)
      max = Math.max(max, Math.abs(a[i]! - (b as number[])[i]!))
    return max
  }
  return Math.abs(a - (b as number))
}

function isRigBone(name: string) {
  return RIG_BONE.test(name)
}

/**
 * Audit one rigged weapon asset.
 *
 * @param buffer content of the `.glb` file
 * @param slug weapon slug, also the name of the weapon root node
 */
export function auditWeaponAnimations(
  buffer: Buffer,
  slug: string,
): WeaponAudit {
  const { json, bin } = parseGlb(buffer)
  const names = json.nodes.map((node) => node.name || '')
  const animations = new Map<string, Tracks>()
  for (const animation of json.animations || []) {
    const tracks: Tracks = new Map()
    for (const channel of animation.channels) {
      const sampler = animation.samplers[channel.sampler]!
      // Time accessors are scalar.
      const times = readAccessor(json, bin, sampler.input) as number[]
      const values = readAccessor(json, bin, sampler.output)
      const nodeName = names[channel.target.node]!
      if (!tracks.has(nodeName)) tracks.set(nodeName, {})
      tracks.get(nodeName)![channel.target.path] = { times, values }
    }
    animations.set(animation.name, tracks)
  }

  const errors: string[] = []
  const durations: Record<string, number> = {}
  const movers: Record<string, Record<string, number>> = {}

  const expected = CLIPS.flatMap((clip) => [`fp_${clip}`, `tp_${clip}`])
  for (const name of expected) {
    if (!animations.has(name)) errors.push(`clip missing: ${name}`)
  }
  for (const name of animations.keys()) {
    const state = name.replace(/^(fp|tp)_/, '')
    if (!expected.includes(name) && !THROW_CLIPS.includes(state)) {
      errors.push(`unexpected clip: ${name}`)
    }
  }

  for (const [name, tracks] of animations) {
    const clip = name.replace(/^(fp|tp)_/, '')
    let duration = 0
    for (const node of tracks.values()) {
      for (const { times } of Object.values(node)) {
        duration = Math.max(duration, times[times.length - 1]!)
      }
    }
    durations[name] = Number(duration.toFixed(4))
    if (duration <= 0) errors.push(`${name}: empty clip`)

    if (LOOP_CLIPS.has(clip)) {
      for (const [node, paths] of tracks) {
        for (const [path, { values }] of Object.entries(paths)) {
          const delta = valueDelta(values[0]!, values[values.length - 1]!)
          if (delta > EPSILON) {
            errors.push(
              `${name}: ${node}.${path} loop is open (delta ${delta.toFixed(4)})`,
            )
          }
        }
      }
    }
  }

  for (const clip of CLIPS) {
    const first = animations.get(`fp_${clip}`)
    const third = animations.get(`tp_${clip}`)
    if (!first || !third) continue
    const nodes = new Set([...first.keys(), ...third.keys()])
    for (const node of nodes) {
      if (isRigBone(node) || node === slug) continue
      const firstPaths = first.get(node) || {}
      const thirdPaths = third.get(node) || {}
      for (const path of new Set([
        ...Object.keys(firstPaths),
        ...Object.keys(thirdPaths),
      ])) {
        const a = firstPaths[path]
        const b = thirdPaths[path]
        if (!a || !b) {
          errors.push(
            `${clip}: ${node}.${path} present in ${a ? 'fp' : 'tp'} only`,
          )
          continue
        }
        if (a.times.length !== b.times.length) {
          errors.push(
            `${clip}: ${node}.${path} key count differs between fp and tp`,
          )
          continue
        }
        let worst = 0
        for (let i = 0; i < a.times.length; i += 1) {
          worst = Math.max(worst, Math.abs(a.times[i]! - b.times[i]!))
          worst = Math.max(worst, valueDelta(a.values[i]!, b.values[i]!))
        }
        if (worst > EPSILON) {
          errors.push(
            `${clip}: ${node}.${path} differs between fp and tp (${worst.toFixed(4)})`,
          )
        }
      }
    }
  }

  for (const [name, tracks] of animations) {
    if (!name.startsWith('fp_')) continue
    const clip = name.slice(3)
    movers[clip] = {}
    for (const [node, paths] of tracks) {
      if (isRigBone(node) || node === slug) continue
      let amplitude = 0
      for (const { values } of Object.values(paths)) {
        for (const value of values) {
          amplitude = Math.max(amplitude, valueDelta(values[0]!, value))
        }
      }
      if (amplitude <= EPSILON) continue
      const short = node.replace(`${slug}_`, '')
      movers[clip]![short] = Number(amplitude.toFixed(4))
      if (STATIC_CLIPS.has(clip)) {
        errors.push(
          `${clip}: weapon piece ${short} animates while the weapon is only carried (amplitude ${amplitude.toFixed(4)})`,
        )
      }
    }
  }

  return { slug, errors, durations, movers }
}

const WEAPON_DIR = 'public/assets/models/weapons'

/** Models of the weapon directory that are projectiles, not held weapons. */
const PROJECTILES = new Set(['toilet-paper-roll'])

/** Audit every rigged weapon asset of the weapon model directory. */
export function auditWeaponDirectory(
  directory: string = WEAPON_DIR,
): WeaponAudit[] {
  return readdirSync(directory)
    .filter((file) => file.endsWith('.glb'))
    .map((file) => file.slice(0, -4))
    .filter((slug) => !PROJECTILES.has(slug))
    .sort()
    .map((slug) =>
      auditWeaponAnimations(readFileSync(join(directory, `${slug}.glb`)), slug),
    )
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url)
if (isMain) {
  const filter = process.argv.slice(2)
  const reports = auditWeaponDirectory().filter(
    (report) => filter.length === 0 || filter.includes(report.slug),
  )
  for (const report of reports) {
    const clips = Object.keys(report.movers).filter(
      (clip) => Object.keys(report.movers[clip]!).length,
    )
    console.log(
      `${report.slug}: ${report.errors.length} error(s) | ${clips
        .map(
          (clip) => `${clip}[${Object.keys(report.movers[clip]!).join(',')}]`,
        )
        .join(' ')}`,
    )
    for (const error of report.errors) console.log(`  - ${error}`)
  }
  const failed = reports.filter((report) => report.errors.length)
  console.log(
    `\n${reports.length} weapon(s) audited, ${failed.length} with errors`,
  )
  process.exitCode = failed.length ? 1 : 0
}
