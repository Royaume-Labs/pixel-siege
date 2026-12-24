// Measures every environment model into src/game/data/model-bounds.json, which
// the generator uses to place models without loading them.
// Run: node tools/environment/build-model-bounds.ts
import { readFileSync, writeFileSync } from 'node:fs'
import { Box3, Matrix4, Quaternion, Vector3 } from 'three'
import type { Quat, Vec3 } from '../character/glb-common.ts'

/** The parts of the glTF JSON measured here. */
interface GltfJson {
  scene?: number
  scenes: { nodes: number[] }[]
  nodes: {
    name?: string
    mesh?: number
    children?: number[]
    matrix?: number[]
    translation?: Vec3
    rotation?: Quat
    scale?: Vec3
  }[]
  meshes: { primitives: { attributes: { POSITION: number } }[] }[]
  accessors: { bufferView: number; byteOffset?: number; count: number }[]
  bufferViews: { byteOffset?: number; byteStride?: number }[]
}

/** One entry of `model-bounds.json`: `[...min, ...max]` boxes. */
interface Entry {
  box: number[]
  bars?: number[][]
  solids?: number[][]
}

const ROOT = 'public/assets/models/environment/'
/** Vertices of one Blockbench cube. */
const CUBE = 24
/** Heights between which a cube stops the player. */
const STEP = 0.35
const HEAD = 1.8
/** Models with a doorway to pass, thin as they are. */
const DOORWAY = /cell-bars/
/** Detailed models keep one box, unless the player is meant to walk in. */
const MOST_BOXES = 24
const WALK_IN = /shell|tunnel|corridor|canopy|gate|arch|pavilion|shelter|bridge/

const round = (value: number) => Math.round(value * 100) / 100
const flat = (box: Box3) =>
  [...box.min.toArray(), ...box.max.toArray()].map(round)

function measure(file: string, slug: string) {
  const data = readFileSync(ROOT + file)
  const length = data.readUInt32LE(12)
  const json = JSON.parse(String(data.subarray(20, 20 + length))) as GltfJson
  const binary = data.subarray(20 + length + 8)
  const all = new Box3()
  const cubes: Box3[] = []
  const bars: Box3[] = []
  const visit = (index: number, parent: Matrix4) => {
    const node = json.nodes[index]!
    const own = node.matrix
      ? new Matrix4().fromArray(node.matrix)
      : new Matrix4().compose(
          new Vector3(...(node.translation ?? [0, 0, 0])),
          new Quaternion(...(node.rotation ?? [0, 0, 0, 1])),
          new Vector3(...(node.scale ?? [1, 1, 1])),
        )
    const world = parent.clone().multiply(own)
    const primitives =
      node.mesh === undefined ? [] : json.meshes[node.mesh]!.primitives
    for (const primitive of primitives) {
      const accessor = json.accessors[primitive.attributes.POSITION]!
      const view = json.bufferViews[accessor.bufferView]!
      const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
      const stride = view.byteStride ?? 12
      let cube = new Box3()
      const bar = node.name?.startsWith('lightbar') ? new Box3() : null
      for (let v = 0; v < accessor.count; v++) {
        const at = start + v * stride
        const point = new Vector3(
          binary.readFloatLE(at),
          binary.readFloatLE(at + 4),
          binary.readFloatLE(at + 8),
        ).applyMatrix4(world)
        all.expandByPoint(point)
        cube.expandByPoint(point)
        bar?.expandByPoint(point)
        if (v % CUBE === CUBE - 1 || v === accessor.count - 1) {
          if (!/door/.test(node.name ?? '')) cubes.push(cube)
          cube = new Box3()
        }
      }
      if (bar) bars.push(bar)
    }
    for (const child of node.children ?? []) visit(child, world)
  }
  for (const node of json.scenes[json.scene ?? 0]!.nodes) {
    visit(node, new Matrix4())
  }

  const size = all.getSize(new Vector3())
  const entry: Entry = { box: flat(all) }
  if (bars.length) entry.bars = bars.map(flat)
  if (size.y <= STEP + 0.05) entry.solids = []
  else if (DOORWAY.test(slug) || (size.x >= 3 && size.z >= 3 && size.y >= 2)) {
    const floor = all.min.y
    const solids = cubes.filter(
      (c) => c.max.y - floor > STEP && c.min.y - floor < HEAD,
    )
    if (solids.length <= MOST_BOXES || WALK_IN.test(slug)) {
      entry.solids = solids.map(flat)
    }
  }
  return entry
}

const { assets } = JSON.parse(String(readFileSync(ROOT + 'manifest.json'))) as {
  assets: { id: string; subcategory: string; model: string }[]
}
const lines = assets.map((asset) => {
  const entry = {
    set: `${asset.id.slice(0, 2)}:${asset.subcategory}`,
    ...measure(asset.model, asset.id.split('/')[1]!),
  }
  return `${JSON.stringify(asset.id)}:${JSON.stringify(entry)}`
})
writeFileSync('src/game/data/model-bounds.json', `{\n${lines.join(',\n')}\n}\n`)
console.log(`${lines.length} models`)
