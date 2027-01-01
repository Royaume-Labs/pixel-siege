/*
 * A weapon of the owner, as Blockbench exports it, into the model of the game:
 * the node tree kept, the cubes under each group merged into one mesh a
 * material (solid, glow, ghost), so that a weapon costs a few draw calls; the
 * clips copied with their channels pointed at the nodes kept. A cube a clip
 * moves on its own keeps its node. An empty group survives, as a bone.
 *
 * Used by `import-arms.ts` for the weapons of the arms delivery and by
 * `import-attachments.ts` for the weapons redone with their parts and
 * attachments under `art/weapons/`.
 */
import { append, decode, emptyShape, Glb, KINDS, kindOf, read as values, type Gltf, type Node } from "./glb-merge.ts"
import { modelOf } from "@/game/data/delivery-ids"

/** What an export holds: its glTF and the bytes of its buffer. */
export interface Export {
  gltf: Gltf
  data: Buffer
}

/** The name of a clip as the game reads it: `<weapon>__<action>`, the weapon as the game names its model. */
const clipName = (name: string) => name.replace(/^([a-z0-9]+)__/, (_, weapon: string) => `${modelOf(weapon)}__`)

/** Copy the clips `wanted` keeps, their channels pointed at the new nodes. */
export const clips = (glb: Glb, gltf: Gltf, data: Buffer, kept: Map<number, number>, wanted: (name: string) => boolean = () => true) => {
  const inputs = new Map<number, number>()
  const outputs = new Map<number, number>()
  const once = (cache: Map<number, number>, index: number, bounds: boolean): number => {
    let found = cache.get(index)

    if (found === undefined) {
      const { type } = gltf.accessors[index]!
      found = glb.accessor(values(gltf, data, index), type, false, bounds)
      cache.set(index, found)
    }

    return found
  }
  return (gltf.animations ?? [])
    .filter(({ name }) => wanted(name))
    .map(({ name, samplers, channels }) => ({
      name: clipName(name),
      samplers: samplers.map(({ input, output, interpolation }) => ({ input: once(inputs, input, true), output: once(outputs, output, false), interpolation })),
      channels: channels.map(({ sampler, target }) => ({
        sampler,
        target: { ...target, node: kept.get(target.node)! },
      })),
    }))
}

/**
 * The node tree of an export, the cubes under each node merged into one mesh
 * a material. A cube a clip moves on its own keeps its node.
 */
export const convertWeapon = ({ gltf, data }: Export, to: string, patch?: (source: Export) => void) => {
  patch?.({ gltf, data })
  const glb = new Glb()
  const nodes: Node[] = []
  const kept = new Map<number, number>()
  const moved = new Set((gltf.animations ?? []).flatMap(({ channels }) => channels.map(({ target }) => target.node)))
  const keep = (index: number): number => {
    const node = gltf.nodes[index]!
    const copy: Node = {
      ...node,
      children: [],
    }
    delete copy.mesh
    const at = nodes.push(copy) - 1
    kept.set(index, at)
    const shapes = KINDS.map(emptyShape)

    const own = (cube: Node) => append(shapes[kindOf(cube.name)]!, gltf, data, cube)

    if (node.mesh !== undefined) {
      // Its own transform stays on the node: take the cube as it is.
      own({ name: node.name, mesh: node.mesh })
    }

    for (const child of node.children ?? []) {
      const next = gltf.nodes[child]!

      if (next.mesh === undefined || next.children?.length || moved.has(child)) {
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
  glb.write(to, { nodes, roots, image: decode(gltf.images[0]!.uri), sampler: gltf.samplers[0], ...(animations.length ? { animations } : {}) })
}
