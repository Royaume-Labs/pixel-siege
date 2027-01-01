/*
 * Sector 2, the town: buildings in rows along the streets, their doors on the
 * pavement, the way an American block is laid out, with a court behind.
 */
import { BLOCKS, PAVEMENT } from "@/game/world/royaume/config"
import { footprint } from "@/game/world/royaume/model-data"
import type { Placement } from "@/game/world/royaume/placements"

/**
 * A row of buildings between two ends of a street, evenly spread. `line` is where
 * their fronts stand; `facing` is `s` or `n` along x, `e` or `w` along z.
 */
const row = (facing: "s" | "n" | "e" | "w", line: number, from: number, to: number, models: readonly string[]): Placement[] => {
  const turn = { s: 0, e: 1, n: 2, w: 3 }[facing]
  const sizes = models.map(footprint)
  const gap = (to - from - sizes.reduce((sum, f) => sum + f.x1 - f.x0, 0)) / models.length
  if (gap < 1.5) throw new RangeError(`No room for ${models.join(", ")}: ${gap.toFixed(1)} m between them`)
  let at = from + gap / 2

  return models.map((model, i): Placement => {
    const { x0, x1, z1 } = sizes[i]
    // Turned about, the right of a building is on the other end.
    const mid = facing === "s" || facing === "w" ? at - x0 : at + x1
    at += x1 - x0 + gap
    const out = { s: -z1, e: -z1, n: z1, w: z1 }[facing]

    return facing === "s" || facing === "n" ? [model, mid, line + out, turn] : [model, line + out, mid, turn]
  })
}

/** Each block: what faces its south street, then its north street, west to east. */
const FRONTS: readonly (readonly [south: readonly string[], north: readonly string[]])[] = [
  [
    ["city-bank", "city-cinema", "city-diner"],
    ["city-homes-a", "city-press", "city-laundry"],
  ],
  [
    ["city-police", "city-books", "city-homes-c"],
    ["flats-long", "city-bar", "city-homes-d"],
  ],
  [
    ["city-clinic", "flats-tall", "city-garage"],
    ["city-homes-b", "flats-corner", "city-pharmacy"],
  ],
  [
    ["flats-tall", "city-homes-b", "city-ruin"],
    ["city-grocery", "city-hotel", "city-pharmacy"],
  ],
  [
    ["city-homes-a", "flats-corner", "city-homes-d"],
    ["city-school", "city-laundry", "city-press"],
  ],
]

/** What fills the court of each block, from its middle: parked cars, washing, a camp, a last redoubt. */
const COURTS: readonly (readonly Placement[])[] = [
  [
    ["car-blue", -26, -5, 1],
    ["wreck-cream", -22, -5, 1, 0.1],
    ["car-red", -18, -5, 1],
    ["wreck-burnt", -10, -4.6, 1, -0.2],
    ["wreck-green", -6, -5, 3],
    ["laundry", 8, -4, 0],
    ["laundry", 8, 1, 0],
    ["dumpster", 22, -7, 0],
    ["dumpster", 26, -7, 0],
    ["shelter", 26, 4, 3],
    ["luggage", 14, 5, 1],
    ["rubble-big", -28, 5, 0],
    ["wreck-over", -14, 5, 0, 0.3],
    ["supplies", 17, 4, 0],
  ],
  [
    ["army-tent", -24, 0, 0],
    ["army-tent", -13, 0, 0],
    ["pyre", -2, 1, 0],
    ["barricade", -30, 6, 1],
    ["luggage", -18, 6, 0],
    ["luggage", -8, 6.4, 1],
    ["wreck-ambulance", 8, -4, 0, 0.1],
    ["container-one", 18, 5, 0],
    ["container-pile", 27, -4, 1],
    ["laundry", 6, 6, 0],
    ["bench", 1, -5, 0],
    ["bench", -4, -5, 0],
    ["bin-full", 13, -6, 0],
  ],
  [
    ["bus", -20, -5, 0],
    ["bus", -6, 5, 0, 0.12],
    ["sandbags", -30, 4, 1],
    ["sandbags", 7, 7, 0],
    ["wreck-van-burnt", 15, 4, 1],
    ["wreck-taxi", 22, -5, 1],
    ["wreck-taxi", 26, -5, 1],
    ["shelter", -30, 9.5, 0],
    ["dumpster", 30, 5, 3],
    ["rubble-small", -12, -1, 0],
    ["luggage", 0, -5, 0],
  ],
  [
    ["laundry", -22, 0, 0],
    ["laundry", -8, 0.6, 0],
    ["car-red", 6, 0, 0],
    ["wreck-blue", 14, 0.4, 0, 0.2],
    ["dumpster", 24, 0, 1],
    ["rubble-small", -30, 0, 0],
  ],
  [
    ["wreck-pickup", -24, 0, 0],
    ["shelter", -14, 0, 0],
    ["luggage", -4, 0.6, 0],
    ["laundry", 8, 0, 0],
    ["dumpster", 20, 0, 0],
    ["wreck-burnt", 28, 0, 1, 0.1],
  ],
]

export const CITY: readonly Placement[] = [
  ...BLOCKS.flatMap((b, i) => [...row("s", b.z1 - PAVEMENT, b.x0 + 1, b.x1 - 1, FRONTS[i][0]), ...row("n", b.z0 + PAVEMENT, b.x0 + 1, b.x1 - 1, FRONTS[i][1])]),
  ...BLOCKS.flatMap((b, i) => COURTS[i].map(([model, x, z, turn, yaw]): Placement => [model, (b.x0 + b.x1) / 2 + x, (b.z0 + b.z1) / 2 + z, turn, yaw])),
  ...[128, 170, 214, 262, 304, 352].flatMap((x): Placement[] => [
    ["pole", x, 6.6, 0],
    ["pole", x + 16, -61.8, 0],
  ]),
  ...row("s", 4.5, 60, 106, ["city-ruin", "city-bar"]),
  ...row("n", 21.5, 60, 106, ["city-garage", "city-books"]),
  ...row("n", 21.5, 296, 376, ["city-grocery", "city-bank", "city-homes-d"]),
  ...row("s", 64, 296, 342, ["city-ruin", "flats-tall"]),
  ...row("s", 4.5, 386, 434, ["city-homes-a", "city-bar"]),
  ...row("n", -49, 389, 430, ["flats-tall", "manor"]),
  ...row("n", 21.5, 384, 424, ["city-homes-d", "manor"]),
  ...row("s", -65, 134, 194, ["city-school", "flats-tall"]),
  ...row("s", -65, 202, 223.6, ["city-homes-d"]),
  ...row("s", -65, 247, 286, ["city-homes-c"]),
  ...row("s", -65, 296, 376, ["city-fire", "city-homes-a", "flats-corner"]),
  ...row("n", 80, 215, 286, ["flats-long", "city-homes-b"]),
  ...row("n", 80, 295, 336, ["manor", "manor"]),
  ["water-tower", 336, -118, 0],
  ["manor", 314, -112, 3],
  ["manor", 236, 118, 3],
]

/** What lies about its buildings, by chance but always the same. */
export const CITY_CLUTTER: readonly string[] = ["dumpster", "bin-full", "bin-over", "rubble-small", "supplies", "bin-full", "luggage", "rubble-small"]
