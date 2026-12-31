/*
 * A delivery of redone weapons as the Blockbench agent writes it, made of
 * cubes and embedded textures, for the tests of `import-attachments.ts`: an
 * MP5 folder beside a folder of models and a catalogue holding a weapon
 * from before.
 */
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { ATTACHMENT_PALETTE } from "@/game/weapons/attachments"
import { Glb } from "../shared/glb-merge.ts"
import { encodePng } from "../shared/png.ts"
import type { PartsFile } from "./import-attachments.ts"

const FLOAT = 5126
const UNSIGNED_SHORT = 5123
const STEEL = [0x39, 0x3b, 0x47]
const BRASS = [0xdc, 0xac, 0x3d]
/** The corners of a unit cube a face, wound for `0 1 2 0 2 3`. */
const CORNERS = [
  [-1, -1, -1],
  [1, -1, -1],
  [1, 1, -1],
  [-1, 1, -1], //
  [-1, -1, 1],
  [-1, 1, 1],
  [1, 1, 1],
  [1, -1, 1], //
  [1, -1, -1],
  [1, -1, 1],
  [1, 1, 1],
  [1, 1, -1], //
  [-1, -1, -1],
  [-1, 1, -1],
  [-1, 1, 1],
  [-1, -1, 1], //
  [-1, 1, -1],
  [1, 1, -1],
  [1, 1, 1],
  [-1, 1, 1], //
  [-1, -1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [1, -1, -1], //
]
const NORMALS = [
  [0, 0, -1],
  [0, 0, 1],
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0], //
]
const CUBE = {
  position: CORNERS.flat().map((value) => value / 2),
  normal: NORMALS.flatMap((normal) => Array.from({ length: 4 }, () => normal).flat()),
  uv: Array.from({ length: 24 }, () => [0, 1]).flat(),
  index: Array.from({ length: 6 }, (_, face) => [0, 1, 2, 0, 2, 3].map((corner) => face * 4 + corner)).flat(),
}

/**
 * A glTF export as Blockbench writes a weapon, a part or an attachment of the
 * owner: a cube a mesh, one texture, one sampler, the buffer and the image
 * embedded; the clips given, if any.
 */
const exportGltf = (path: string, nodes: object[], colour = STEEL, animations: { node: number }[] = []) => {
  const bytes: Buffer[] = []
  const views: object[] = []
  const accessors: object[] = []
  let length = 0
  const add = (data: Buffer, componentType: number, type: string, count: number, bounds = false) => {
    const padding = (4 - (length % 4)) % 4

    bytes.push(Buffer.alloc(padding), data)
    length += padding + data.length
    views.push({ buffer: 0, byteOffset: length - data.length, byteLength: data.length })
    accessors.push({
      bufferView: views.length - 1,
      componentType,
      count,
      type,
      ...(bounds && {
        min: [-0.5, -0.5, -0.5],
        max: [0.5, 0.5, 0.5],
      }),
    })
    return accessors.length - 1
  }
  const floats = (values: number[], type: string, count: number, bounds = false) => {
    const data = Buffer.alloc(values.length * 4)
    values.forEach((value, at) => data.writeFloatLE(value, at * 4))
    return add(data, FLOAT, type, count, bounds)
  }
  const shorts = (values: number[]) => {
    const data = Buffer.alloc(values.length * 2)
    values.forEach((value, at) => data.writeUInt16LE(value, at * 2))
    return add(data, UNSIGNED_SHORT, "SCALAR", values.length)
  }

  writeFileSync(
    path,
    JSON.stringify({
      asset: { version: "2.0" },
      scene: 0,
      scenes: [
        {
          nodes: [0],
        },
      ],
      nodes,
      meshes: [
        {
          primitives: [
            {
              attributes: {
                POSITION: floats(CUBE.position, "VEC3", 24, true),
                NORMAL: floats(CUBE.normal, "VEC3", 24),
                TEXCOORD_0: floats(CUBE.uv, "VEC2", 24),
              },
              indices: shorts(CUBE.index),
              material: 0,
            },
          ],
        },
      ],
      materials: [
        {
          pbrMetallicRoughness: {
            baseColorTexture: { index: 0 },
          },
        },
      ],
      textures: [{ sampler: 0, source: 0 }],
      samplers: [{}],
      images: [{ uri: `data:image/png;base64,${encodePng(1, 1, Uint8Array.from(colour.length === 4 ? colour : [...colour, 255])).toString("base64")}` }],
      ...(animations.length && {
        animations: animations.map(({ node }, at) => ({
          name: `reload_${at}`,
          samplers: [{ input: floats([0, 1], "SCALAR", 2, true), output: floats([0, -1, 0, 0, 0, 0], "VEC3", 2) }],
          channels: [
            {
              sampler: 0,
              target: { node, path: "translation" },
            },
          ],
        })),
      }),
      accessors,
      bufferViews: views,
      buffers: [{ uri: `data:application/octet-stream;base64,${Buffer.concat(bytes).toString("base64")}` }],
    }),
  )
}

/** The magazine bone of a base: where it stands, turned as given. */
interface Bone {
  translation: number[]
  rotation?: number[]
}

export const MAG: Bone = {
  translation: [0, -0.109375, -0.18125],
}
export const REST = [0, 0, 0, 1]

/** The base of a weapon as Blockbench exports it: the weapon, its body a group of cubes, the bone its magazine follows where it has one, and two clips moving nodes of their own. */
const base = (mag: Bone | null, clips = [2, 3]) => [
  {
    name: "weapon",
    children: [1, ...(mag ? [3] : []), ...clips.map((_, at) => (mag ? 4 : 3) + at)],
  },
  {
    name: "body",
    children: [2],
  },
  { name: "body_core", mesh: 0 },
  ...(mag ? [{ name: "mag", ...mag }] : []),
  ...clips.map((_, at) => ({ name: `clip_${at}`, children: [] as number[] })),
]

/** The indexes of the nodes the clips of a base move. */
const clipNodes = (mag: Bone | null, clips: number[]) => clips.map((_, at) => ({ node: (mag ? 4 : 3) + at }))

/** A model of the arms delivery as the game keeps it, for the clips to be compared with. */
const gameGlb = (path: string, clips: number) => {
  new Glb().write(path, {
    nodes: [
      {
        name: "weapon",
        children: [1],
      },
      { name: "body" },
      { name: "mag" },
    ],
    roots: [0],
    image: encodePng(1, 1, Uint8Array.from([...STEEL, 255])),
    sampler: {},
    animations: Array.from({ length: clips }, (_, at) => ({
      name: `reload_${at}`,
      samplers: [],
      channels: [
        {
          sampler: 0,
          target: { node: 2, path: "translation" },
        },
      ],
    })),
  })
}

/** The parts of an MP5 as the Blockbench agent writes them: the muzzle cap and the magazine as parts, an attachment for each, in Blockbench units as `parts.json` holds them. */
export const parts = (extra: Partial<PartsFile> = {}): PartsFile => ({
  weapon: "mp5",
  base: { file: "base.bbmodel" },
  parts: {
    muzzle: {
      file: "parts/muzzle.bbmodel",
      mount: "mount_muzzle",
      translation: [0, 2.15, -8.2],
    },
    magazine: {
      file: "parts/magazine.bbmodel",
      mount: "mount_magazine",
      translation: [0, 0.9, -2.3],
      rotation: [0, 0, 0],
    },
  },
  attachments: {
    "extended-magazine": {
      file: "attachments/extended-magazine.bbmodel",
      mount: "mount_magazine",
      translation: [0, 0.9, -2.3],
      rotation: [0, 0, 0],
      hides: ["magazine"],
    },
    compensator: {
      file: "attachments/compensator.bbmodel",
      mount: "mount_muzzle",
      translation: [0, 2.15, -8.2],
      hides: ["muzzle"],
    },
  },
  ...extra,
})

/** The MP5 with its barrel as a part and the long barrel that replaces it: the barrel says where the muzzle plane then stands, for the muzzle cap to follow. */
export const barrelled = (): PartsFile =>
  parts({
    parts: {
      ...parts().parts,
      barrel: {
        file: "parts/barrel.bbmodel",
        mount: "mount_barrel",
        translation: [0, 2.15, -6.4],
      },
    },
    attachments: {
      ...parts().attachments,
      "long-barrel": {
        file: "attachments/long-barrel.bbmodel",
        mount: "mount_barrel",
        translation: [0, 2.15, -6.4],
        muzzle_at: [0, 0, -2.43],
        hides: ["barrel"],
      },
    },
  })

export const roots: string[] = []

export interface Options {
  mag?: Bone | null
  clips?: number[]
  /** The colour of the texture of the attachments; the base's, where `base` says otherwise. */
  colour?: number[]
  base?: number[]
  withGame?: boolean
  withUmp45?: boolean
}

/** A folder of redone weapons with the MP5, beside a folder of models and a catalogue holding `ump45` from before. */
export const delivery = (
  file: PartsFile = parts(),
  { mag = MAG, clips = [2, 3], colour = BRASS, base: baseColour = STEEL, withGame = true, withUmp45 = true }: Options = {},
) => {
  const root = mkdtempSync(join(tmpdir(), "attachments-"))
  roots.push(root)
  const art = join(root, "art")
  const arms = join(root, "arms")
  const catalogue = join(root, "catalogue.json")

  mkdirSync(join(art, "mp5", "parts"), { recursive: true })
  mkdirSync(join(art, "mp5", "attachments"), { recursive: true })
  mkdirSync(arms)
  writeFileSync(join(art, "palette.json"), JSON.stringify(ATTACHMENT_PALETTE))
  writeFileSync(join(art, "mp5", "parts.json"), JSON.stringify(file))
  // A source and the export Blockbench made of it, as a delivery holds them.
  writeFileSync(join(art, "mp5", "base.bbmodel"), "{}")
  exportGltf(join(art, "mp5", "base.gltf"), base(mag, clips), baseColour, clipNodes(mag, clips))
  writeFileSync(join(art, "mp5", "parts", "magazine.bbmodel"), "{}")
  exportGltf(join(art, "mp5", "parts", "magazine.gltf"), [{ name: "magazine", mesh: 0 }])
  writeFileSync(join(art, "mp5", "parts", "muzzle.bbmodel"), "{}")
  exportGltf(join(art, "mp5", "parts", "muzzle.gltf"), [{ name: "muzzle", mesh: 0 }])
  writeFileSync(join(art, "mp5", "parts", "barrel.bbmodel"), "{}")
  exportGltf(join(art, "mp5", "parts", "barrel.gltf"), [{ name: "barrel", mesh: 0 }])
  writeFileSync(join(art, "mp5", "attachments", "extended-magazine.bbmodel"), "{}")
  exportGltf(join(art, "mp5", "attachments", "extended-magazine.gltf"), [{ name: "extended-magazine", mesh: 0 }], colour)
  writeFileSync(join(art, "mp5", "attachments", "long-barrel.bbmodel"), "{}")
  exportGltf(join(art, "mp5", "attachments", "long-barrel.gltf"), [{ name: "long-barrel", mesh: 0 }], colour)
  writeFileSync(join(art, "mp5", "attachments", "compensator.bbmodel"), "{}")
  exportGltf(
    join(art, "mp5", "attachments", "compensator.gltf"),
    [
      {
        name: "compensator",
        children: [1],
      },
      { name: "compensator_body", mesh: 0 },
    ],
    BRASS,
  )
  if (withGame) gameGlb(join(arms, "mp5.glb"), 2)

  if (withUmp45) {
    mkdirSync(join(arms, "ump45", "attachments"), { recursive: true })
    mkdirSync(join(arms, "ump45", "parts"), { recursive: true })
    writeFileSync(join(arms, "ump45", "attachments", "laser.glb"), "")
  }

  writeFileSync(catalogue, JSON.stringify({ palette: ATTACHMENT_PALETTE, weapons: withUmp45 ? { ump45: {} } : {} }))
  return { art, arms, catalogue }
}

export const glb = (path: string) => {
  const bytes = readFileSync(path)
  const length = bytes.readUInt32LE(12)
  return JSON.parse(bytes.subarray(20, 20 + length).toString()) as {
    nodes: {
      name: string
      mesh?: number
    }[]
    meshes: { primitives: object[] }[]
    animations?: { name: string }[]
  }
}
