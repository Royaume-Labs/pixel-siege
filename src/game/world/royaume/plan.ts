/* The whole kingdom, read once from the owner's map. */
import { MODELS, PLACEMENTS, ROADS, type ModelName } from "@/game/data/kingdom-map"
import { dressKingdom } from "@/game/world/royaume/dressing"
import { plantForest, type Tree } from "@/game/world/royaume/trees"

/** A model standing in the kingdom. */
export interface Prop {
  name: ModelName
  x: number
  y: number
  z: number
  /** Quarter turns; at 0 the model faces -z. */
  turn: number
  scale: number
  /** A house of a back yard, seldom seen. */
  back: boolean
}

export interface Road {
  minx: number
  minz: number
  maxx: number
  maxz: number
  dirt: boolean
}

/** Ground worn or grown over under a set piece. */
export interface Patch {
  minx: number
  minz: number
  maxx: number
  maxz: number
  y: number
  ground: "dirt" | "grass"
}

/** Position and size of a halo, or of the pool of light under a lamp. */
export type Light = readonly [x: number, y: number, z: number, size: number]

export interface KingdomScene {
  props: readonly Prop[]
  roads: readonly Road[]
  patches: readonly Patch[]
  glows: readonly Light[]
  pools: readonly Light[]
  trees: readonly Tree[]
}

const LAMPS = new Set<ModelName>(["iron_street_lamp", "lantern_post"])

const rows = (list: string) => list.split(",").map((row) => row.split(" ").map(Number))

export const planKingdom = (): KingdomScene => {
  const names = Object.keys(MODELS) as ModelName[]
  const glows: Light[] = []
  const pools: Light[] = []
  const placed = rows(PLACEMENTS).map(([model, x, z, turn, scale, y, back]): Prop => ({
    name: names[model!]!,
    x: x! / 10,
    y: y! / 10,
    z: z! / 10,
    turn: turn!,
    scale: scale! / 100,
    back: back === 1,
  }))

  const dressing = dressKingdom(placed)
  const props = [...placed, ...dressing.props]

  for (const prop of props) {
    if (!LAMPS.has(prop.name)) continue

    const top = MODELS[prop.name][2] * prop.scale
    glows.push([prop.x, prop.y + top * 0.8, prop.z, 4])
    pools.push([prop.x, prop.y + 0.12, prop.z, 11])
  }

  const roads = rows(ROADS).map(([minx, minz, maxx, maxz, dirt]) => ({ minx: minx!, minz: minz!, maxx: maxx!, maxz: maxz!, dirt: dirt === 1 }))

  const { patches } = dressing
  return {
    props,
    roads,
    patches,
    glows,
    pools,
    trees: plantForest(),
  }
}
