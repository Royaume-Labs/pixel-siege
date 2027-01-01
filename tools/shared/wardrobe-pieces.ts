/*
 * The pieces of one collection of the wardrobe, as the game loads them: one
 * mesh per bone and per piece, so that a dressed soldier costs a few draw
 * calls. Shared by the import of a delivery and by the one of a collection.
 */
import { append, decode, emptyShape, Glb, KINDS, kindOf, type Gltf, type Node } from "./glb-merge.ts"

/** Names of the piece groups, and the cubes under each. */
export const piecesOf = (gltf: Gltf) => {
  return gltf.nodes.filter(({ name }) => name.includes("__"))
}

export const writePieces = (
  path: string,
  source: {
    gltf: Gltf
    data: Buffer
  },
  /** The id of the game for the id of a piece as the export names it; itself when none. */
  rename: (piece: string) => string = (piece) => piece,
) => {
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

    // A piece is every node named `<piece>__<bone>`: the piece under the name the game gives it.
    const [piece = "", bone = ""] = group.name.split("__")
    const name = `${rename(piece)}__${bone}`
    const mesh = glb.mesh(name, shapes)
    if (mesh !== null) nodes.push({ name, mesh })
  }

  glb.write(path, { nodes, roots: nodes.map((_, i) => i), image: decode(gltf.images[0]!.uri), sampler: gltf.samplers[0] })
}
