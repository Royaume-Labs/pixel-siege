/* What Blender recorded about each model, in the model's own axes. */
import castle from "@/game/world/royaume/models/castle.json" with { type: "json" }
import city from "@/game/world/royaume/models/city.json" with { type: "json" }
import factory from "@/game/world/royaume/models/factory.json" with { type: "json" }
import grounds from "@/game/world/royaume/models/grounds.json" with { type: "json" }
import housing from "@/game/world/royaume/models/housing.json" with { type: "json" }
import market from "@/game/world/royaume/models/market.json" with { type: "json" }
import military from "@/game/world/royaume/models/military.json" with { type: "json" }
import wrecks from "@/game/world/royaume/models/wrecks.json" with { type: "json" }

export interface ModelData {
  /** `x0, x1, y0, y1, z0, z1` */
  boxes: number[][]
  /** `x, y, z, radius, power, halo, flicker` */
  lights?: number[][]
  /** `x, y, z, quarter turns` */
  torches?: number[][]
  /** `x, y, z, quarter turns, scale` */
  banners?: number[][]
  /** `x, y of the sill, z, quarter turns, width, height, broken` */
  panes?: number[][]
  /** `x, y, z of the hinge, quarter turns, width, height, style, state` */
  doors?: number[][]
  /** `x, y, z, quarter turns, width, height, style, up`, then the lever: `x, y, z, quarter turns` */
  gates?: number[][]
  /** `x, y, z, size` */
  fires?: number[][]
  /** `cell of the atlas, x, y, z, width, depth, yaw (a quarter turn on a wall), on a wall` */
  marks?: number[][]
  /** `x, y, z, yaw, pose` */
  bodies?: number[][]
}

/** The parts Blender builds: one GLB and one JSON each. */
export const PARTS = ["market", "housing", "military", "castle", "grounds", "city", "wrecks", "factory"]
/** A name that ends in `~in` is the furniture of another model: the map reads both as one, the drawing does not. */
export const MODELS: Record<string, ModelData> = { ...market, ...housing, ...military, ...castle, ...grounds, ...city, ...wrecks, ...factory }

for (const [name, more] of Object.entries(MODELS)) {
  if (!name.endsWith("~in")) continue
  const whole = MODELS[name.slice(0, -3)] as unknown as Record<string, number[][]>
  for (const [k, list] of Object.entries(more as unknown as Record<string, number[][]>)) whole[k] = [...(whole[k] ?? []), ...list]
  delete MODELS[name]
}

export const COS = [1, 0, -1, 0]
export const SIN = [0, 1, 0, -1]
/** A point of a model once turned, as `rotation.y = turn * PI / 2` does it. */
export const turned = (x: number, z: number, turn: number) => [x * COS[turn] + z * SIN[turn], z * COS[turn] - x * SIN[turn]] as const

/** Half width and depth of a model at turn 0, from its boxes. */
export const footprint = (model: string) => {
  const { boxes } = MODELS[model]
  const least = (k: number) => Math.min(...boxes.map((b) => b[k]))
  const most = (k: number) => Math.max(...boxes.map((b) => b[k]))

  return {
    x0: least(0),
    x1: most(1),
    z0: least(4),
    z1: most(5),
  }
}
