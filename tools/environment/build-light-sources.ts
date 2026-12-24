#!/usr/bin/env node
// Inventories every environment model that can emit light, from the node names
// of its GLB, and writes `src/game/data/light-sources.ts` and
// `docs/light-sources.md`. Run again after adding or renaming model parts.
//
// Usage: node tools/environment/build-light-sources.ts

import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

type Kind =
  | 'street'
  | 'flood'
  | 'lamp'
  | 'lantern'
  | 'window'
  | 'neon'
  | 'screen'
  | 'fire'
  | 'lava'
  | 'candle'
  | 'beacon'
  | 'signal'
  | 'vehicle'
  | 'led'

/** Bounds of one mesh node of a model. */
interface NodeBounds {
  name: string
  min: number[]
  max: number[]
}

/** The parts of the glTF JSON this inventory reads. */
interface GltfJson {
  nodes: { name: string; mesh?: number }[]
  meshes: { primitives: { attributes: { POSITION: number } }[] }[]
  accessors: { min: number[]; max: number[] }[]
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const MODELS_DIR = join(ROOT, 'public', 'assets', 'models', 'environment')

/** colour, intensity, range (metres) of each kind of source. */
const KINDS: Record<Kind, [color: number, intensity: number, range: number]> = {
  street: [0xffc877, 90, 28],
  flood: [0xf2f6ff, 220, 45],
  lamp: [0xffd29a, 35, 14],
  lantern: [0xffbe6a, 25, 12],
  window: [0xffc98a, 20, 12],
  neon: [0xff4fa0, 30, 14],
  screen: [0x8fc4ff, 10, 7],
  fire: [0xff7a2a, 60, 18],
  lava: [0xff5a1f, 25, 10],
  candle: [0xffa645, 8, 6],
  beacon: [0x4a7dff, 30, 18],
  signal: [0xff5040, 12, 10],
  vehicle: [0xfff2d0, 20, 12],
  led: [0x66ccff, 4, 4],
}

/** Node names that shine, by the kind they suggest; first match wins. */
const PARTS: [Kind, RegExp][] = [
  ['fire', /^(fire|firebox|flames?|embers|coals)$/],
  ['lava', /^lava$/],
  ['neon', /^(neon|bottle_sign)$/],
  ['beacon', /^(beacons?|lightbar|lightbar_rear)$/],
  ['signal', /^(signals?|lens|lenses)$/],
  ['lantern', /^lanterns?$/],
  [
    'lamp',
    /^(lights?|lamps?|lamp_[lr]|pier_lamps|rotor_lamp|bulbs?|glow|footlights|lightmast|searchlight|spotlight)$/,
  ],
  ['screen', /^(screens?|side_screens|monitors?|displays?|indicator)$/],
  ['candle', /^(candles?|torch)$/],
  ['led', /^leds?$/],
]

/** Parts whose name matches but which give no light. */
const NOT_LIGHTS: Record<string, string[]> = {
  'kelp-cluster': ['bulbs'],
  'industrial-sawtooth-roof': ['monitor'],
  'steel-mill': ['monitor'],
  'airport-fire-truck': ['monitor'],
  'port-tanker-berth': ['monitor'],
  'welding-bench': ['torch'],
  'welding-station': ['screen'],
  'motorway-barrier-segment': ['screen'],
  'park-cricket-sight-screen': ['screen'],
  'sewage-plant-building': ['screen'],
  'sewer-overflow': ['screen'],
  'projector-screen': ['screen'],
  'optician-shop-shell': ['displays'],
  'locksmith-shop': ['display'],
  'watch-shop': ['display'],
  'pretzel-stand': ['display'],
  'pharmacy-building': ['display'],
  'tire-shop': ['display'],
}

/** Sources whose shining part has another name. */
const EXTRA: Record<string, [Kind, string[]]> = {
  'ceiling-lamp': ['lamp', ['shade']],
  'floor-lamp': ['lamp', ['shade']],
  'table-lamp': ['lamp', ['shade']],
  'desk-lamp': ['lamp', ['head']],
  'wall-sconce': ['lamp', ['shade']],
  'hospital-exam-light': ['lamp', ['head']],
  'grow-lamp': ['neon', ['head']],
  'temple-lantern': ['lantern', ['body']],
  'computer-monitor': ['screen', ['panel']],
  'tv-stand': ['screen', ['tv']],
  'game-console': ['screen', ['tv']],
  'vending-machine': ['screen', ['header', 'products']],
  'drug-vending-kiosk': ['screen', ['window']],
  'arcade-pinball-machine': ['screen', ['backbox']],
  'arcade-claw-machine': ['neon', ['top']],
  'pub-jukebox': ['neon', ['tubes', 'window']],
  'diner-jukebox': ['neon', ['top']],
  'neon-sign-bar': ['neon', ['glass_tube', 'letters', 'olive', 'underline']],
  'neon-sign-open': ['neon', ['letters', 'border']],
  'motel-sign': ['neon', ['letters', 'vacancy', 'arrow']],
  'motel-sign-pole': ['neon', ['sign', 'letters', 'vacancy', 'arrow']],
  'strip-club-light-rig': ['neon', ['spots']],
  'airport-approach-lights': [
    'flood',
    ['bar1', 'bar2', 'bar3', 'bar4', 'bar5'],
  ],
  'airport-runway-sign': ['led', ['text']],
  'pet-store-aquarium': ['screen', ['water']],
  'aquarium-tank-large': ['screen', ['water']],
  'traffic-signal-pedestrian': ['signal', ['stop_figure']],
  'glassblowing-furnace': ['fire', ['mouth']],
  'blast-furnace': ['fire', ['tap']],
  'casino-building': ['neon', ['sign']],
  'emergency-exit-corridor-segment': ['led', ['sign']],
  'fire-door': ['led', ['sign']],
  'parking-garage-level-shell': ['led', ['sign']],
  'pharmacy-cross-sign': ['neon', ['sign']],
  'used-car-lot-sign': ['lamp', []],
  taxi: ['vehicle', ['sign']],
  'taxi-minivan': ['vehicle', ['sign']],
}

const VEHICLES = /^(09|10|36|37)-/
const WRECKAGE = /^(16|36)-/
/** Lit only in the buildings that are still occupied. */
const WINDOW_PARTS = /^(windows|shopfront|shopwindow|signage)$/
const FLOODS = /floodlight|stadium|apron|light-tower|searchlight/
const STREET = /streetlight|lamppost/

const base = (name: string) => name.replace(/[-_ ]?\d+$/, '')

function nodesOf(path: string): NodeBounds[] {
  const bytes = readFileSync(path)
  const json = JSON.parse(
    bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString(),
  ) as GltfJson
  return json.nodes
    .filter((node) => node.mesh !== undefined)
    .map((node) => {
      // The filter above keeps mesh nodes only.
      const accessors = json.meshes[node.mesh!]!.primitives.map(
        (part) => json.accessors[part.attributes.POSITION]!,
      )
      const edge = (
        side: 'min' | 'max',
        pick: (...values: number[]) => number,
      ) =>
        [0, 1, 2].map((axis) => pick(...accessors.map((a) => a[side][axis]!)))
      return {
        name: node.name,
        min: edge('min', Math.min),
        max: edge('max', Math.max),
      }
    })
}

const union = (nodes: NodeBounds[]) => ({
  min: [0, 1, 2].map((i) => Math.min(...nodes.map((n) => n.min[i]!))),
  max: [0, 1, 2].map((i) => Math.max(...nodes.map((n) => n.max[i]!))),
})

function sourceOf(category: string, slug: string, nodes: NodeBounds[]) {
  const vehicle = VEHICLES.test(category)
  const extra = EXTRA[slug]
  const kinds: Kind[] = []
  const lamps: NodeBounds[] = []
  const windows: NodeBounds[] = []
  for (const node of nodes) {
    const part = base(node.name)
    if (NOT_LIGHTS[slug]?.includes(part)) continue
    if (extra && (extra[1].includes(part) || extra[1].includes(node.name))) {
      lamps.push(node)
      continue
    }
    if (WINDOW_PARTS.test(part)) {
      if (!vehicle && !WRECKAGE.test(category)) windows.push(node)
      continue
    }
    const match = PARTS.find(([, pattern]) => pattern.test(part))
    if (!match) continue
    // A wreck has no battery left: only its flames shine.
    if (WRECKAGE.test(category) && match[0] !== 'fire') continue
    kinds.push(match[0])
    lamps.push(node)
  }
  if (lamps.length === 0 && windows.length === 0) return null
  const order = PARTS.map(([kind]) => kind)
  let kind =
    extra?.[0] ??
    kinds.sort((a, b) => order.indexOf(a) - order.indexOf(b))[0] ??
    'window'
  if (kind === 'lamp' && vehicle) kind = 'vehicle'
  else if (kind === 'lamp' && FLOODS.test(slug)) kind = 'flood'
  else if (kind === 'lamp' && STREET.test(slug)) kind = 'street'

  const all = union(nodes)
  const lit = lamps.length ? union(lamps) : null
  // Panes alone: the light spills out in front of the model (`-z`).
  const at = lit
    ? [0, 1, 2].map((i) => (lit.min[i]! + lit.max[i]!) / 2)
    : [(all.min[0]! + all.max[0]!) / 2, 2, all.min[2]! - 1]
  // Lamps that stand clear of their pole shine from just under the head.
  // Only a lamp becomes a street light, so `lit` is set.
  if (kind === 'street') at[1] = lit!.min[1]!
  return {
    kind,
    at: at.map((value) => Math.round(value * 100) / 100),
    lamps: [...new Set(lamps.map((node) => base(node.name)))],
    windows: [...new Set(windows.map((node) => base(node.name)))],
  }
}

const sources: ({ id: string } & NonNullable<ReturnType<typeof sourceOf>>)[] =
  []
let total = 0
for (const category of readdirSync(MODELS_DIR).filter((d) => /^\d/.test(d))) {
  const files = readdirSync(join(MODELS_DIR, category)).filter((file) =>
    file.endsWith('.glb'),
  )
  total += files.length
  for (const file of files.sort()) {
    const slug = file.slice(0, -4)
    const source = sourceOf(
      category,
      slug,
      nodesOf(join(MODELS_DIR, category, file)),
    )
    if (source) sources.push({ id: `${category}/${slug}`, ...source })
  }
}

const list = (names: string[]) =>
  `[${names.map((name) => `'${name}'`).join(', ')}]`
const hex = (value: number) => `0x${value.toString(16).padStart(6, '0')}`

writeFileSync(
  join(ROOT, 'src', 'game', 'data', 'light-sources.ts'),
  `/*
 * Generated by tools/environment/build-light-sources.ts: do not edit by hand.
 * Every environment model that can emit light. See docs/light-sources.md.
 */

export interface LightKind {
  color: number
  intensity: number
  /** Metres. */
  range: number
}

export interface LightSource extends LightKind {
  kind: string
  /** Emitter in model space: metres, +Y up, front towards -Z. */
  at: readonly [number, number, number]
  /** Model parts that always glow at night. */
  lamps: readonly string[]
  /** Model parts that glow only where the building is occupied. */
  windows: readonly string[]
}

const KINDS = Object.freeze({
${Object.entries(KINDS)
  .map(
    ([name, [color, intensity, range]]) =>
      `  ${name}: Object.freeze({ color: ${hex(color)}, intensity: ${intensity}, range: ${range} }),`,
  )
  .join('\n')}
})

const source = (
  kind: keyof typeof KINDS,
  at: readonly [number, number, number],
  lamps: readonly string[],
  windows: readonly string[] = [],
): LightSource =>
  Object.freeze({ kind, ...KINDS[kind], at, lamps, windows })

export const LIGHT_SOURCES: Readonly<Record<string, LightSource>> =
  Object.freeze({
${sources
  .map(
    ({ id, kind, at, lamps, windows }) =>
      `    '${id}': source('${kind}', [${at.join(', ')}], ${list(lamps)}${windows.length ? `, ${list(windows)}` : ''}),`,
  )
  .join('\n')}
  })
`,
)

const byKind = (Object.keys(KINDS) as Kind[]).map((kind) => ({
  kind,
  ids: sources.filter((s) => s.kind === kind).map((s) => s.id),
}))

writeFileSync(
  join(ROOT, 'docs', 'light-sources.md'),
  `# Light sources

Generated by \`node tools/environment/build-light-sources.ts\`. At night, only
the models below emit light, plus the sun or moon, the sky and the muzzle flash.

${sources.length} of the ${total} environment models can emit light.

## How it works

- The inventory reads the node names of every GLB (\`lamp\`, \`lanterns\`,
  \`screen\`, \`neon\`, \`fire\`, \`windows\`...), plus explicit inclusions and
  exclusions in the script. Painted signs, reflective or passive parts and the
  lamps of wrecks are left out.
- \`src/game/data/light-sources.ts\` gives each model its colour, intensity,
  range, emitter position and glowing parts.
- Glowing parts are marked on the merged geometry and lit by the shader: no
  extra draw call. A fixed pool of point lights follows the sources nearest to
  the viewer.
- Windows glow only in occupied buildings, and vehicle lights only on a few
  parked vehicles; both are picked from the structure id.
- Lights switch on one by one between 17:30 and 20:30, and off between 05:00
  and 07:00 (ten minute days, a run starts at 09:00). The hour is picked from
  the structure id.
- A source whose colliders are all destroyed stops emitting.

## Kinds

| Kind | Colour | Intensity | Range (m) | Models |
| --- | --- | --- | --- | --- |
${byKind
  .map(({ kind, ids }) => {
    const [color, intensity, range] = KINDS[kind]
    return `| ${kind} | \`${hex(color)}\` | ${intensity} | ${range} | ${ids.length} |`
  })
  .join('\n')}

## Models

${byKind
  .filter(({ ids }) => ids.length)
  .map(
    ({ kind, ids }) =>
      `### ${kind}\n\n${ids.map((id) => `- \`${id}\``).join('\n')}`,
  )
  .join('\n\n')}
`,
)

console.log(`${sources.length} light sources out of ${total} models`)
