import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, describe, expect, it } from "vitest"
import { CHESTS, importChests, type ImportPaths, type Measures } from "./import-chests.ts"

const ROOT = fileURLToPath(new URL("../..", import.meta.url))
const TOOL = "tools/loot/import-chests.ts"
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])
const WIDTHS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 } as const
const FACES = [
  {
    n: [0, 0, -1],
    c: [
      [1, 0, 0],
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
  },
  {
    n: [0, 0, 1],
    c: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
  },
  {
    n: [1, 0, 0],
    c: [
      [1, 0, 1],
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
    ],
  },
  {
    n: [-1, 0, 0],
    c: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
  },
  {
    n: [0, 1, 0],
    c: [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0],
    ],
  },
  {
    n: [0, -1, 0],
    c: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
  },
] as const

/** The Blockbench source of a chest of the delivery, named in French as the owner does. */
const sourceOf = (folder: string) =>
  JSON.stringify({
    name: folder,
    textures: [{ name: folder, source: `data:image/png;base64,${PNG.toString("base64")}` }],
    elements: [],
  })

/**
 * A glTF export as Blockbench writes a chest: a `body` of one cube from
 * `(-0.5, -0.6, -0.5)`, a `lid` of one cube hinged on its back edge, a small
 * rune under `fx_rune` on the lid, and the clips asked for. The root carries
 * the French name of the model. A `glow` is a thin plate inside the body,
 * under it or loose at the root.
 */
const gltf = (name: string, clips: readonly string[], lid = true, turns = true, body = "body_core", glow: "body" | "root" | false = false) => {
  const bytes: Buffer[] = []
  const views: object[] = []
  const accessors: object[] = []
  let length = 0
  const add = (data: Buffer, componentType: number, type: string, bounds = false) => {
    const padding = (4 - (length % 4)) % 4

    if (padding) bytes.push(Buffer.alloc(padding))
    length += padding
    views.push({ buffer: 0, byteOffset: length, byteLength: data.length })
    bytes.push(data)
    length += data.length
    const width = WIDTHS[type as keyof typeof WIDTHS]
    const values =
      componentType === 5126
        ? Array.from({ length: data.length / 4 }, (_, at) => data.readFloatLE(at * 4))
        : Array.from({ length: data.length / 2 }, (_, at) => data.readUInt16LE(at * 2))
    const columns = Array.from({ length: width }, (_, axis) => values.filter((_, at) => at % width === axis))

    accessors.push({
      bufferView: views.length - 1,
      componentType,
      count: values.length / width,
      type,
      ...(bounds ? { min: columns.map((column) => Math.min(...column)), max: columns.map((column) => Math.max(...column)) } : {}),
    })
    return accessors.length - 1
  }
  const floats = (values: number[], type: string, bounds = false) => {
    const data = Buffer.alloc(values.length * 4)
    values.forEach((value, at) => data.writeFloatLE(value, at * 4))
    return add(data, 5126, type, bounds)
  }
  const cube = () => {
    const position: number[] = []
    const normal: number[] = []
    const uv: number[] = []
    const index: number[] = []

    FACES.forEach(({ n, c }, face) => {
      for (const point of c) {
        position.push(...point)
        normal.push(...n)
        uv.push(0, 0)
      }

      index.push(face * 4, face * 4 + 1, face * 4 + 2, face * 4, face * 4 + 2, face * 4 + 3)
    })
    const indices = Buffer.alloc(index.length * 2)
    index.forEach((value, at) => indices.writeUInt16LE(value, at * 2))
    return {
      attributes: { POSITION: floats(position, "VEC3", true), NORMAL: floats(normal, "VEC3"), TEXCOORD_0: floats(uv, "VEC2") },
      indices: add(indices, 5123, "SCALAR"),
    }
  }
  const nodes = [
    {
      name: "lid_core",
      mesh: 0,
      translation: [-0.5, 0, -1],
    },
    {
      name: lid ? "lid" : "cover",
      translation: [0, 0, 0.5],
      children: [0, 4],
    },
    {
      name: body,
      mesh: 1,
      translation: [-0.5, -0.6, -0.5],
      scale: [1, 0.6, 1],
    },
    { name: "body", children: glow === "body" ? [2, 7] : [2] },
    {
      name: "fx_rune",
      translation: [0.4, 0.8, -0.9],
      children: [5],
    },
    {
      name: "rune",
      mesh: 2,
      scale: [0.1, 0.1, 0.1],
    },
    {
      name,
      children: [1, 3],
    },
    {
      name: "glow",
      mesh: 3,
      translation: [-0.25, -0.3, -0.25],
      scale: [0.5, 0.05, 0.5],
    },
  ]
  const sampler = (times: number[], values: number[], type: string) => ({ input: floats(times, "SCALAR", true), output: floats(values, type) })
  const turned = {
    sampler: 0,
    target: { node: turns ? 1 : 3, path: "rotation" },
  }
  const rune = {
    sampler: 1,
    target: { node: 4, path: "scale" },
  }
  const animations = {
    open: {
      name: "open",
      samplers: [
        sampler([0, 0.5], [0, 0, 0, 1, 0.42, 0, 0, 0.91], "VEC4"),
        sampler([0, 0.5], [1, 1, 1, 1.2, 1.2, 1.2], "VEC3"),
      ],
      channels: [turned, rune],
    },
    close: {
      name: "close",
      samplers: [sampler([0, 0.5], [0.42, 0, 0, 0.91, 0, 0, 0, 1], "VEC4")],
      channels: [turned],
    },
    idle: {
      name: "idle",
      samplers: [sampler([0, 1, 2], [1, 1, 1, 1.1, 1.1, 1.1, 1, 1, 1], "VEC3")],
      channels: [{ sampler: 0, target: rune.target }],
    },
  }

  return JSON.stringify({
    asset: { version: "2.0" },
    scene: 0,
    scenes: [{ nodes: glow === "root" ? [6, 7] : [6] }],
    nodes,
    meshes: [
      cube(),
      cube(),
      cube(),
      ...(glow ? [cube()] : []),
    ].map((primitives) => ({
      primitives: [primitives],
    })),
    materials: [
      {
        pbrMetallicRoughness: {
          baseColorTexture: { index: 0 },
        },
      },
    ],
    textures: [{ sampler: 0, source: 0, name }],
    samplers: [{ magFilter: 9728, minFilter: 9728 }],
    images: [{ uri: `data:image/png;base64,${PNG.toString("base64")}` }],
    animations: clips.map((clip) => animations[clip as keyof typeof animations]),
    accessors,
    bufferViews: views,
    buffers: [{ uri: `data:application/octet-stream;base64,${Buffer.concat(bytes).toString("base64")}`, byteLength: length }],
  })
}

/**
 * A delivery of a chest per style, each the export described, in the folders
 * the owner names in French, with the previews of the set.
 */
const delivery = (clips: readonly string[], lid = true, turns = true, body = "body_core", glow: "body" | "root" | false = false) => {
  const root = mkdtempSync(join(tmpdir(), "chests-"))
  roots.push(root)

  for (const folder of Object.keys(CHESTS)) {
    mkdirSync(join(root, folder))
    writeFileSync(join(root, folder, `${folder}.gltf`), gltf(folder, clips, lid, turns, body, glow))
    writeFileSync(join(root, folder, `${folder}.bbmodel`), sourceOf(folder))
    writeFileSync(join(root, folder, `${folder}.png`), PNG)
  }

  writeFileSync(join(root, "apercu.png"), PNG)
  writeFileSync(join(root, "apercu_ouvert.png"), PNG)

  return root
}

/** An empty folder the tool writes into. */
const output = (): ImportPaths => {
  const out = mkdtempSync(join(tmpdir(), "chests-out-"))
  roots.push(out)
  return {
    models: join(out, "models"),
    art: join(out, "art"),
    measures: join(out, "measures.json"),
  }
}

/** The JSON chunk of a glb, and a reader of its accessors. */
const glb = (path: string) => {
  const file = readFileSync(path)
  const size = file.readUInt32LE(12)
  type Accessor = {
    bufferView: number
    byteOffset?: number
    componentType: number
    count: number
    type: string
    min?: number[]
    max?: number[]
  }
  const json = JSON.parse(file.toString("utf8", 20, 20 + size)) as {
    scenes: { nodes: number[] }[]
    nodes: {
      name: string
      children?: number[]
      translation?: number[]
      scale?: number[]
      mesh?: number
    }[]
    meshes: {
      name: string
      primitives: {
        attributes: { POSITION: number }
        material: number
      }[]
    }[]
    materials: {
      name: string
      emissiveTexture?: { index: number }
      emissiveFactor?: number[]
      extensions?: Record<string, object>
    }[]
    extensionsUsed?: string[]
    animations: {
      name: string
      samplers: {
        input: number
        output: number
      }[]
      channels: {
        sampler: number
        target: {
          node: number
          path: string
        }
      }[]
    }[]
    accessors: Accessor[]
    bufferViews: { byteOffset?: number }[]
    images: { mimeType: string }[]
  }
  const values = (index: number) => {
    const accessor = json.accessors[index]!
    const start = 28 + size + (json.bufferViews[accessor.bufferView]!.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
    const width = WIDTHS[accessor.type as keyof typeof WIDTHS]
    return Array.from({ length: accessor.count * width }, (_, at) =>
      accessor.componentType === 5126 ? +file.readFloatLE(start + at * 4).toFixed(4) : file.readUInt16LE(start + at * 2),
    )
  }
  return {
    json,
    values,
    head: file.toString("utf8", 20, 20 + size),
  }
}

const roots: string[] = []

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

describe("importChests", () => {
  it("renames everything in English, keeps the sources, writes a merged model per style and their measures", () => {
    const paths = output()
    const measures = importChests(delivery(["open", "close", "idle"]), paths)

    expect(Object.keys(measures)).toEqual(Object.values(CHESTS))
    // The lowest cube starts 0.6 under the pivot; the chest spans a metre either way and 1.6 up.
    const expected: Measures = { base: 0.6, halfX: 0.5, halfZ: 0.5, height: 1.6 }
    expect(measures.military).toEqual(expected)
    expect(JSON.parse(readFileSync(paths.measures!, "utf8"))).toEqual(measures)

    const models = Object.values(CHESTS).map((style) => `chest-${style}`)
    expect(readdirSync(paths.models!).sort()).toEqual(models.map((model) => `${model}.glb`).sort())
    expect(readdirSync(paths.art!).sort()).toEqual([...models, "preview-open.png", "preview.png"].sort())

    for (const [folder, style] of Object.entries(CHESTS)) {
      const model = `chest-${style}`
      // The source kept names its model and its texture as the game does; the folder of the owner is not kept.
      expect(JSON.parse(readFileSync(join(paths.art!, model, `${model}.bbmodel`), "utf8"))).toEqual({
        name: model,
        textures: [{ name: model, source: expect.any(String) }],
        elements: [],
      })
      expect(readFileSync(join(paths.art!, model, `${model}.png`)).equals(PNG)).toBe(true)
      expect(folder).not.toBe(model)
    }

    expect(readFileSync(join(paths.art!, "preview-open.png")).equals(PNG)).toBe(true)

    const { json, values, head } = glb(join(paths.models!, "chest-royal.glb"))
    // Nothing of the delivery's French is left in the model.
    expect(head).toMatch(/^[ -~]*$/)
    expect(head).not.toContain("coffre")
    // A node a clip moves comes before the mesh of its parent, merged after its children.
    expect(json.nodes.map(({ name }) => name)).toEqual(["chest-royal", "lid", "fx_rune", "fx_rune_cubes", "lid_cubes", "body", "body_cubes"])
    expect(json.meshes.map(({ name }) => name)).toEqual(["fx_rune_cubes", "lid_cubes", "body_cubes"])
    expect(json.nodes[1]!.translation).toEqual([0, 0, 0.5])
    expect(json.nodes[1]!.children).toEqual([2, 4])
    expect(json.nodes[2]).toMatchObject({
      translation: [0.4, 0.8, -0.9],
      children: [3],
    })
    expect(json.materials.map(({ name }) => name)).toEqual(["solid", "glow", "ghost"])
    expect(json.extensionsUsed).toBeUndefined()
    expect(json.images).toEqual([{ bufferView: expect.any(Number), mimeType: "image/png" }])
    expect(json.animations.map(({ name }) => name)).toEqual(["opening", "open", "idle"])

    // One mesh per node kept: the rune, a cube of its own under `fx_rune`, scaled by its node.
    const bounds = (node: number) => {
      const { attributes } = json.meshes[json.nodes[node]!.mesh!]!.primitives[0]!
      const { min, max } = json.accessors[attributes.POSITION]!
      return [...min!, ...max!].map((value) => +value.toFixed(3))
    }
    expect([4, 3, 6].map((node) => json.nodes[node]!.mesh)).toEqual([1, 0, 2])
    expect(bounds(4)).toEqual([-0.5, 0, -1, 0.5, 1, 0])
    expect(bounds(3)).toEqual([0, 0, 0, 0.1, 0.1, 0.1])
    expect(bounds(6)).toEqual([-0.5, -0.6, -0.5, 0.5, 0, 0.5])

    const [opening, open, idle] = json.animations
    expect(opening!.channels.map(({ target }) => [json.nodes[target.node]!.name, target.path])).toEqual([
      ["lid", "rotation"],
      ["fx_rune", "scale"],
    ])
    expect(values(opening!.samplers[0]!.input)).toEqual([0, 0.5])
    expect(values(opening!.samplers[0]!.output)).toEqual([0, 0, 0, 1, 0.42, 0, 0, 0.91])
    // The open pose is the last key of the opening, held on two keys.
    expect(values(open!.samplers[0]!.input)).toEqual([0, 0.1])
    expect(values(open!.samplers[0]!.output)).toEqual([0.42, 0, 0, 0.91, 0.42, 0, 0, 0.91])
    expect(values(open!.samplers[1]!.output)).toEqual([1.2, 1.2, 1.2, 1.2, 1.2, 1.2])
    expect(idle!.channels.map(({ target }) => [json.nodes[target.node]!.name, target.path])).toEqual([["fx_rune", "scale"]])
    expect(values(idle!.samplers[0]!.input)).toEqual([0, 1, 2])
  })

  it("goes without an idle clip", () => {
    const paths = output()
    importChests(delivery(["open", "close"]), paths)

    expect(glb(join(paths.models!, "chest-ordinary.glb")).json.animations.map(({ name }) => name)).toEqual(["opening", "open"])
  })

  it("keeps the glow of a crate whole, a node of its own over a material that glows past its texture", () => {
    const paths = output()
    const measures = importChests(delivery(["open", "close"], true, true, "body_core", "body"), paths)

    // The plate lies inside the body: the chest measures the same.
    expect(measures.royal).toEqual({ base: 0.6, halfX: 0.5, halfZ: 0.5, height: 1.6 })
    const { json, values, head } = glb(join(paths.models!, "chest-royal.glb"))
    // Where it stood, under the body, before the cubes of the body merged after it.
    expect(json.nodes.map(({ name }) => name)).toEqual(["chest-royal", "lid", "fx_rune", "fx_rune_cubes", "lid_cubes", "body", "glow", "body_cubes"])
    expect(json.nodes[5]!.children).toEqual([6, 7])
    expect(json.nodes[6]).toEqual({
      name: "glow",
      mesh: 2,
      translation: [-0.25, -0.3, -0.25],
      scale: [0.5, 0.05, 0.5],
    })
    expect(json.nodes[7]).toEqual({ name: "body_cubes", mesh: 3 })
    expect(json.meshes.map(({ name }) => name)).toEqual(["fx_rune_cubes", "lid_cubes", "glow", "body_cubes"])
    // The cube stays in the space of its node, and leaves the body.
    expect(values(json.meshes[2]!.primitives[0]!.attributes.POSITION).every((value) => value === 0 || value === 1)).toBe(true)
    expect(json.meshes[2]!.primitives[0]!.material).toBe(3)
    expect(json.meshes[3]!.primitives.map(({ material }) => material)).toEqual([0])
    // The material of the pieces that glow, brighter; the file says it uses the extension, and keeps its lengths.
    expect(json.materials.map(({ name }) => name)).toEqual(["solid", "glow", "ghost", "seam"])
    expect(json.materials[3]).toEqual({
      ...json.materials[1],
      name: "seam",
      extensions: {
        KHR_materials_emissive_strength: { emissiveStrength: 3 },
      },
    })
    expect(json.extensionsUsed).toEqual(["KHR_materials_emissive_strength"])
    expect(head).toMatch(/^[ -~]*$/)
    const file = readFileSync(join(paths.models!, "chest-royal.glb"))

    expect(file.readUInt32LE(8)).toBe(file.length)
    expect(file.readUInt32LE(12)).toBe(head.length)
  })

  it("keeps a glow loose at the root the same way", () => {
    const paths = output()
    importChests(delivery(["open"], true, true, "body_core", "root"), paths)

    const { json } = glb(join(paths.models!, "chest-kingdom.glb"))
    // A root of its own, after the tree of the chest.
    expect(json.nodes.map(({ name }) => name)).toEqual(["chest-kingdom", "lid", "fx_rune", "fx_rune_cubes", "lid_cubes", "body", "body_cubes", "glow"])
    expect(json.scenes[0]!.nodes).toEqual([0, 7])
    expect(json.materials[3]!.name).toBe("seam")
  })

  it("refuses an export without the opening clip, the lid, or the one turning the other", () => {
    const paths = output()

    expect(() => importChests(delivery(["idle", "close"]), paths)).toThrow(/no "open" clip/)
    expect(() => importChests(delivery(["open"], false), paths)).toThrow(/no "lid" node/)
    expect(() => importChests(delivery(["open"], true, false), paths)).toThrow(/does not turn "lid"/)
    expect(() => importChests(mkdtempSync(join(tmpdir(), "chests-")), paths)).toThrow(/ENOENT/)
  })

  it("refuses a name the delivery still gives in French", () => {
    expect(() => importChests(delivery(["open"], true, true, "corps_piÃ¨ce"), output())).toThrow(/is not English/)
  })

  it("wants the folder of the delivery on the command line", () => {
    expect(() => execFileSync(process.execPath, [TOOL], { cwd: ROOT })).toThrow(/Missing the chests folder/)
  })
})
