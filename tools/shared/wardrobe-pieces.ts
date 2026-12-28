/*
 * The pieces of one collection of the wardrobe, as the game loads them: one
 * mesh per bone and per piece, so that a dressed soldier costs a few draw
 * calls. Shared by the import of a delivery and by the one of a collection.
 */
import { append, decode, emptyShape, Glb, KINDS, kindOf, type Gltf, type Node } from './glb-merge.ts'

/** Names of the piece groups, and the cubes under each. */
export function piecesOf(gltf: Gltf) {
  return gltf.nodes.filter(({ name }) => name.includes('__'))
}

export function writePieces(
  path: string,
  source: {
    gltf: Gltf
    data: Buffer
  },
) {
  const { gltf, data } = source
  const glb = new Glb()
  const nodes: Node[] = []

  for (const group of piecesOf(gltf)) {
    const shapes = KINDS.map(emptyShape)

    for (const child of group.children ?? []) {
      const cube = gltf.nodes[child]!

      if (cube.mesh === undefined) {
        throw new Error(`${group.name}: nested group ${cube.name}`)
      }

      append(shapes[kindOf(cube.name)]!, gltf, data, cube)
    }

    const mesh = glb.mesh(group.name, shapes)
    if (mesh !== null) nodes.push({ name: group.name, mesh })
  }

  glb.write(path, { nodes, roots: nodes.map((_, i) => i), image: decode(gltf.images[0]!.uri), sampler: gltf.samplers[0] })
}
