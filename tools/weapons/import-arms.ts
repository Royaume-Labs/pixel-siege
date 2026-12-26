/*
 * Turns the arms and weapons of the owner into the models of the game: the
 * first-person arms, one file per weapon, and the weapon clips of the soldier.
 *
 *   node tools/weapons/import-arms.ts <unzipped arms folder>
 *
 * A clip is named `<weapon>__<action>` on the arms and on the soldier, and
 * `<action>` (`fps_<action>` in first person) on the weapon.
 */
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  append,
  decode,
  emptyShape,
  Glb,
  KINDS,
  kindOf,
  load,
  read,
  type Gltf,
  type Node,
} from '../character/glb-merge.ts'
import { playerBlue } from '../character/player-blue.ts'

const MODELS = 'public/assets/models/arms'
const SCOPES = 'public/assets/ui'

/** Copy the clips `wanted` keeps, their channels pointed at the new nodes. */
function clips(
  glb: Glb,
  gltf: Gltf,
  data: Buffer,
  kept: Map<number, number>,
  wanted: (name: string) => boolean = () => true,
) {
  const inputs = new Map<number, number>()
  const outputs = new Map<number, number>()
  const once = (
    cache: Map<number, number>,
    index: number,
    bounds: boolean,
  ): number => {
    let found = cache.get(index)
    if (found === undefined) {
      const { type } = gltf.accessors[index]!
      found = glb.accessor(read(gltf, data, index), type, false, bounds)
      cache.set(index, found)
    }
    return found
  }
  return (gltf.animations ?? [])
    .filter(({ name }) => wanted(name))
    .map(({ name, samplers, channels }) => ({
      name,
      samplers: samplers.map(({ input, output, interpolation }) => ({
        input: once(inputs, input, true),
        output: once(outputs, output, false),
        interpolation,
      })),
      channels: channels.map(({ sampler, target }) => ({
        sampler,
        target: { ...target, node: kept.get(target.node)! },
      })),
    }))
}

/**
 * The node tree of an export, the cubes under each node merged into one mesh.
 * A cube a clip moves on its own keeps its node.
 */
function convert(from: string, to: string, patched = false) {
  const source = load(from)
  const { gltf, data } = source
  // The only red of the arms and of the soldier is their crown patch.
  if (patched) playerBlue(source)
  const glb = new Glb()
  const nodes: Node[] = []
  const kept = new Map<number, number>()
  const moved = new Set(
    (gltf.animations ?? []).flatMap(({ channels }) =>
      channels.map(({ target }) => target.node),
    ),
  )
  const keep = (index: number): number => {
    const node = gltf.nodes[index]!
    const copy: Node = { ...node, children: [] }
    delete copy.mesh
    const at = nodes.push(copy) - 1
    kept.set(index, at)
    const shapes = KINDS.map(emptyShape)
    const own = (cube: Node) =>
      append(shapes[kindOf(cube.name)]!, gltf, data, cube)
    if (node.mesh !== undefined) {
      // Its own transform stays on the node: take the cube as it is.
      own({ name: node.name, mesh: node.mesh })
    }
    for (const child of node.children ?? []) {
      const next = gltf.nodes[child]!
      if (
        next.mesh === undefined ||
        next.children?.length ||
        moved.has(child)
      ) {
        copy.children!.push(keep(child))
      } else own(next)
    }
    const name = `${node.name}_cubes`
    const mesh = glb.mesh(name, shapes)
    if (mesh !== null) copy.children!.push(nodes.push({ name, mesh }) - 1)
    if (!copy.children!.length) delete copy.children
    return at
  }
  const roots = gltf.scenes[0]!.nodes.map(keep)
  const animations = clips(glb, gltf, data, kept)
  glb.write(to, {
    nodes,
    roots,
    image: decode(gltf.images[0]!.uri),
    sampler: gltf.samplers[0],
    ...(animations.length ? { animations } : {}),
  })
}

/** The bones of the soldier and its weapon clips, without any cube. */
function soldierClips(from: string, to: string) {
  const source = load(from)
  const { gltf, data } = source
  playerBlue(source)
  const glb = new Glb()
  const nodes: Node[] = []
  const kept = new Map<number, number>()
  const keep = (index: number): number => {
    const node = gltf.nodes[index]!
    const copy: Node = { ...node }
    const at = nodes.push(copy) - 1
    kept.set(index, at)
    const bones = (node.children ?? []).filter(
      (child) => gltf.nodes[child]!.mesh === undefined,
    )
    if (bones.length) copy.children = bones.map(keep)
    else delete copy.children
    return at
  }
  const roots = gltf.scenes[0]!.nodes.map(keep)
  glb.write(to, {
    nodes,
    roots,
    image: decode(gltf.images[0]!.uri),
    sampler: gltf.samplers[0],
    animations: clips(glb, gltf, data, kept, (name) => name.includes('__')),
  })
}

const root = process.argv[2]
if (!root) throw new Error('Missing the unzipped arms folder')
const { armes } = JSON.parse(
  readFileSync(join(root, 'weapons.json'), 'utf8'),
) as { armes: { id: string; dossier: string }[] }

mkdirSync(MODELS, { recursive: true })
mkdirSync(SCOPES, { recursive: true })
convert(join(root, 'fps/fps_arms.gltf'), join(MODELS, 'fps-arms.glb'), true)
soldierClips(
  join(root, 'player/player_soldier_arms.gltf'),
  join(MODELS, 'soldier-clips.glb'),
)
for (const { id, dossier } of armes) {
  convert(join(root, dossier, `${id}.gltf`), join(MODELS, `${id}.glb`))
}
for (const scope of ['sniper', 'svd', 'arbalete']) {
  const name = scope === 'arbalete' ? 'crossbow' : scope
  copyFileSync(
    join(root, `ui/scope_${scope}.png`),
    join(SCOPES, `scope-${name}.png`),
  )
}
console.log(`${armes.length} weapons`)
