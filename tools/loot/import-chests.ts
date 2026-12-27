/*
 * Turns the chests of the owner into the models of the game: one glb per
 * chest, its cubes merged and its clips named as the game plays them, and the
 * measures the game rests it on the ground with.
 *
 *   node tools/loot/import-chests.ts <chests folder>
 *
 * A delivery holds a folder per chest: `<name>.bbmodel`, the source with its
 * `<name>.png`, and the `<name>.gltf` Blockbench made of them. The owner names
 * them in French and the repository holds nothing in French: `CHESTS` is the
 * table of these names to the ones of the game. The sources are kept under
 * `art/loot/chests/chest-<style>/`, and the model, its texture and its nodes
 * are renamed in the glb and in the source kept.
 *
 * The export's `open` clip turns its `lid` node: it becomes `opening`, and
 * `open` is the pose it ends on, so that a chest first seen open stands open at
 * once. `idle` is kept for the closed chest. An export without the lid or
 * without the clip is refused.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { append, decode, emptyShape, Glb, KINDS, kindOf, load, read, rotate, type Gltf, type Node } from '../shared/glb-merge.ts'

/** The chests of the delivery, named as the owner does, by their style in the game. */
export const CHESTS = {
  coffre_ordinaire: 'ordinary',
  coffre_militaire: 'military',
  coffre_royaume: 'kingdom',
  coffre_noble: 'noble',
  coffre_royal: 'royal',
  coffre_zombie: 'zombie',
  coffre_ravitaillement: 'supply',
} as const

export type ChestStyle = (typeof CHESTS)[keyof typeof CHESTS]

/** Everything of a chest in the game is named after its model. */
const modelOf = (style: ChestStyle) => `chest-${style}`
/** The previews of the delivery, closed and open, kept beside the sources. */
const PREVIEWS: Readonly<Record<string, string>> = { apercu: 'preview', apercu_ouvert: 'preview-open' }

const MODELS = 'public/assets/models/loot'
const ART = 'art/loot/chests'
const MEASURES = 'src/game/data/chest-models.json'
/** The node the opening clip turns, the clip that opens, and the one a closed chest loops on. */
const LID = 'lid'
const OPENS = 'open'
const IDLE = 'idle'
/** Seconds a held pose lasts: a clip needs two keys. */
const HELD = 0.1
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

/** What the game needs to rest a chest on the ground, in metres. */
export interface Measures {
  /** Height of the pivot over the ground: the lowest point of the model, the other way. */
  base: number
  /** Half width and half depth of the model, front towards -z. */
  halfX: number
  halfZ: number
  height: number
}

type Clip = Gltf['animations'][number]

export interface ImportPaths {
  models?: string
  art?: string
  measures?: string
}

/** A name of the delivery in English: the model of its chest, or itself when it never was French. */
function english(name: string, folder: string): string {
  const style = (CHESTS as Record<string, ChestStyle>)[name]
  const renamed = style ? modelOf(style) : name

  // Anything but printable ASCII: the owner's French, or another tongue, stays out of the repository.
  if (/[^ -~]/.test(renamed)) throw new Error(`${folder}: "${name}" is not English`)

  return renamed
}

/** The Blockbench source with its model and its texture named as the game does; its cubes are already English. */
function sourceOf(text: string, folder: string) {
  const model = JSON.parse(text) as {
    name: string
    textures: { name: string }[]
  }
  model.name = english(model.name, folder)

  for (const texture of model.textures) texture.name = english(texture.name, folder)

  return JSON.stringify(model)
}

/** What the game needs of an export: a `lid` with cubes under it, turned by the `open` clip. */
function checked(gltf: Gltf, folder: string): Clip {
  const lid = gltf.nodes.findIndex((node) => node.name === LID)
  const holdsCube = (index: number): boolean => {
    const node = gltf.nodes[index]!
    return node.mesh !== undefined || (node.children ?? []).some(holdsCube)
  }
  const opening = gltf.animations.find(({ name }) => english(name, folder) === OPENS)

  if (lid === -1 || !holdsCube(lid)) throw new Error(`${folder}: no "${LID}" node with cubes under it`)
  if (!opening) throw new Error(`${folder}: no "${OPENS}" clip`)
  if (!opening.channels.some(({ target }) => target.node === lid && target.path === 'rotation')) {
    throw new Error(`${folder}: the "${OPENS}" clip does not turn "${LID}"`)
  }

  return opening
}

/**
 * The tree of an export, its nodes renamed, the cubes under each node merged
 * into one mesh of its own. A node a clip moves keeps its own mesh, under the
 * node.
 */
function convert(gltf: Gltf, data: Buffer, folder: string) {
  const glb = new Glb()
  const nodes: Node[] = []
  const kept = new Map<number, number>()
  const moved = new Set(gltf.animations.flatMap(({ channels }) => channels.map(({ target }) => target.node)))
  const keep = (index: number): number => {
    const node = gltf.nodes[index]!
    const copy: Node = {
      ...node,
      name: english(node.name, folder),
      children: [],
    }
    delete copy.mesh
    const at = nodes.push(copy) - 1
    kept.set(index, at)
    const shapes = KINDS.map(emptyShape)

    // Every cube passes by the table, merged or not: a French name is refused.
    if (node.mesh !== undefined) append(shapes[kindOf(copy.name)]!, gltf, data, { ...node, name: copy.name })

    for (const child of node.children ?? []) {
      const next = gltf.nodes[child]!
      const name = english(next.name, folder)

      if (next.mesh === undefined || next.children?.length || moved.has(child)) copy.children!.push(keep(child))
      else append(shapes[kindOf(name)]!, gltf, data, { ...next, name })
    }

    const name = `${copy.name}_cubes`
    const mesh = glb.mesh(name, shapes)
    if (mesh !== null) copy.children!.push(nodes.push({ name, mesh }) - 1)
    if (!copy.children!.length) delete copy.children
    return at
  }
  const roots = gltf.scenes[0]!.nodes.map(keep)

  return { glb, nodes, roots, kept }
}

/** The clips the game plays: `opening`, the `open` it ends on, and `idle` when the export has one. */
function clips(gltf: Gltf, data: Buffer, kept: Map<number, number>, glb: Glb, opening: Clip, folder: string): Clip[] {
  const inputs = new Map<number, number>()
  const outputs = new Map<number, number>()
  const once = (cache: Map<number, number>, index: number, bounds: boolean): number => {
    let found = cache.get(index)

    if (found === undefined) {
      found = glb.accessor(read(gltf, data, index), gltf.accessors[index]!.type, false, bounds)
      cache.set(index, found)
    }

    return found
  }
  const channels = (clip: Clip) =>
    clip.channels.map(({ sampler, target }) => ({
      sampler,
      target: { ...target, node: kept.get(target.node)! },
    }))
  const copy = (clip: Clip, name: string): Clip => ({
    name,
    samplers: clip.samplers.map(({ input, output, interpolation }) => ({
      input: once(inputs, input, true),
      output: once(outputs, output, false),
      interpolation,
    })),
    channels: channels(clip),
  })
  // The pose a clip ends on, held: what a chest first seen open is posed with.
  const held: Clip = {
    name: OPENS,
    samplers: opening.samplers.map(({ output, interpolation }) => {
      const values = read(gltf, data, output)
      const last = values.slice((values.length / gltf.accessors[output]!.count) * -1)

      return {
        input: glb.accessor([0, HELD], 'SCALAR', false, true),
        output: glb.accessor([...last, ...last], gltf.accessors[output]!.type),
        interpolation,
      }
    }),
    channels: channels(opening),
  }
  const idle = gltf.animations.find(({ name }) => english(name, folder) === IDLE)

  return [copy(opening, 'opening'), held, ...(idle ? [copy(idle, IDLE)] : [])]
}

/** Where the model stands in its own space, whatever the tree that holds its cubes. */
function measuresOf(gltf: Gltf, data: Buffer): Measures {
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  const walk = (index: number, toRoot: (point: number[]) => number[]) => {
    const { translation = [0, 0, 0], rotation = [0, 0, 0, 1], scale = [1, 1, 1], mesh, children } = gltf.nodes[index]!
    const here = (point: number[]) =>
      toRoot(rotate([point[0]! * scale[0]!, point[1]! * scale[1]!, point[2]! * scale[2]!], rotation).map((value, axis) => value + translation[axis]!))

    for (const { attributes } of mesh === undefined ? [] : gltf.meshes[mesh]!.primitives) {
      const position = read(gltf, data, attributes.POSITION!)

      for (let at = 0; at < position.length; at += 3) {
        const point = here([position[at]!, position[at + 1]!, position[at + 2]!])

        for (let axis = 0; axis < 3; axis++) {
          min[axis] = Math.min(min[axis]!, point[axis]!)
          max[axis] = Math.max(max[axis]!, point[axis]!)
        }
      }
    }

    for (const child of children ?? []) walk(child, here)
  }

  for (const root of gltf.scenes[0]!.nodes) walk(root, (point) => point)

  const round = (value: number) => Math.round(value * 1e4) / 1e4

  return {
    base: round(-min[1]!),
    halfX: round(Math.max(-min[0]!, max[0]!)),
    halfZ: round(Math.max(-min[2]!, max[2]!)),
    height: round(max[1]! - min[1]!),
  }
}

/** Imports every chest of a delivery; what each measures, by style. */
export function importChests(root: string, { models = MODELS, art = ART, measures: written = MEASURES }: ImportPaths = {}) {
  const measures: Partial<Record<ChestStyle, Measures>> = {}
  mkdirSync(models, { recursive: true })
  mkdirSync(art, { recursive: true })

  for (const [folder, style] of Object.entries(CHESTS) as [string, ChestStyle][]) {
    const model = modelOf(style)
    const source = join(root, folder)
    const png = readFileSync(join(source, `${folder}.png`))

    if (!png.subarray(0, 8).equals(PNG)) throw new Error(`${folder}.png is not a PNG`)

    mkdirSync(join(art, model), { recursive: true })
    writeFileSync(join(art, model, `${model}.bbmodel`), sourceOf(readFileSync(join(source, `${folder}.bbmodel`), 'utf8'), folder))
    writeFileSync(join(art, model, `${model}.png`), png)

    const { gltf, data } = load(join(source, `${folder}.gltf`))
    const opening = checked(gltf, folder)
    const { glb, nodes, roots, kept } = convert(gltf, data, folder)

    glb.write(join(models, `${model}.glb`), {
      nodes,
      roots,
      image: decode(gltf.images[0]!.uri),
      sampler: gltf.samplers[0],
      animations: clips(gltf, data, kept, glb, opening, folder),
    })
    measures[style] = measuresOf(gltf, data)
  }

  for (const [of, as] of Object.entries(PREVIEWS)) {
    if (existsSync(join(root, `${of}.png`))) copyFileSync(join(root, `${of}.png`), join(art, `${as}.png`))
  }

  const done = measures as Record<ChestStyle, Measures>
  // A chest per line, as the formatter of the repository lays the file out.
  const lines = Object.entries(done).map(
    ([style, { base, halfX, halfZ, height }]) => `  "${style}": { "base": ${base}, "halfX": ${halfX}, "halfZ": ${halfZ}, "height": ${height} }`,
  )
  writeFileSync(written, `{\n${lines.join(',\n')}\n}\n`)
  return done
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error('Missing the chests folder')

  const imported = importChests(process.argv[2])
  console.log(`${Object.keys(imported).length} chests imported`)
}
