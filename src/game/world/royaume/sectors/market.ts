/*
 * Sector 1, the royal market: a square caught on its busiest day, and the old
 * town around it, its houses in rows along lanes, their yards behind.
 */
import { kindAt } from "@/game/world/royaume/grid"
import { footprint } from "@/game/world/royaume/model-data"
import type { Placement } from "@/game/world/royaume/placements"

/**
 * Houses side by side, from the west or north end. `line` is where their fronts
 * stand; `facing` is `s` or `n` along x, `e` or `w` along z. A number leaves a gap.
 */
const terrace = (facing: "s" | "n" | "e" | "w", line: number, from: number, houses: readonly (string | number)[]): Placement[] => {
  const turn = { s: 0, e: 1, n: 2, w: 3 }[facing]
  let at = from

  return houses.flatMap((house): Placement[] => {
    if (typeof house === "number") {
      at += house

      return []
    }
    const { x0, x1, z1 } = footprint(house)
    // Turned about, the right of a house is on the other end.
    const mid = facing === "s" || facing === "w" ? at - x0 : at + x1
    at += x1 - x0 + 1.7
    const out = facing === "s" || facing === "e" ? -z1 : z1

    return [facing === "s" || facing === "n" ? [house, mid, line + out, turn] : [house, line + out, mid, turn]]
  })
}

const PLOTS = ["garden", "woodpile", "garden", "market-tent", "supplies", "garden", "cart-over", "stall-dead", "garden", "rubble-small", "cart"]

/** Kitchen gardens, camps and heaps on what is left before the ramparts: `across` by `down` plots from a corner, those that fit on the floor. */
const plots = (x: number, z: number, across: number, down: number, first: number): Placement[] => {
  return Array.from({ length: across * down }, (_, i): Placement => {
    const model = PLOTS[(first + i * 3) % PLOTS.length]

    return [model, x + (i % across) * 17, z + Math.floor(i / across) * 11, model === "market-tent" || model === "garden" ? 0 : (i * 3 + first) % 4]
  }).filter(([, a, b]) => [-6, 0, 6].every((u) => [-5, 0, 5].every((v) => kindAt(a + u, b + v) === "1")))
}

const FALLEN = ["dead-merchant", "luggage", "dead-crowd"]

/** Those who ran down a lane, and what they dropped. None of it stops a body. */
const lane = (x0: number, x1: number, z: number, first: number) =>
  Array.from({ length: Math.floor((x1 - x0) / 13) }, (_, i): Placement => [
    FALLEN[(first + i) % FALLEN.length],
    x0 + 6 + i * 13 + ((i * 5) % 4),
    z + (i % 2 ? 1.7 : -1.7),
    (i + first) % 4,
  ])

/** Around the square: the trades, their doors on the stalls. */
const SQUARE: readonly Placement[] = [
  ["market-hall", -29, 134, 0],
  ["fountain", -32, 178, 0],
  ...terrace("e", -87, 152.5, ["shop-armoury", "shop-bakery", "house-open"]),
  ...terrace("w", 25, 150, ["shop-butcher", "shop-tavern", "shop-apothecary", "shop-tailor"]),
  ...terrace("s", 147, -73, ["house-held", "house-open"]),
  ...terrace("s", 147, -5, ["shop-forge", "house-held"]),
  ...terrace("n", 199, -80, ["house-shut", "house-held", "house-burnt"]),
  ...terrace("n", 199, -8, ["house-open", "house-dead"]),
  ["market-halles", -68, 171, 0],
  // Two files of stalls on each side of the fountain; the axes stay free.
  ["stall-red", -50, 158, 0],
  ["stall-fish", -40, 158, 0],
  ["stall-cloth", -18, 158, 0],
  ["stall-green", -8, 158, 0],
  ["stall-dead", 4, 158, 0],
  ["stall-green", -51, 168, 0],
  ["stall-dead", -8, 168, 0, 0.3],
  ["stall-long", 6, 168, 0],
  ["stall-long", -52, 187, 2],
  ["stall-red", -11, 187, 2],
  ["stall-burnt", 0, 187, 2],
  ["stall-cloth", 11, 186, 2],
  ["stall-burnt", -72, 192, 2],
  ["stall-fish", -61, 192, 2],
  ["cart-over", -41, 196, 0, 0.4],
  ["cart", -15, 197, 0, 0.3],
  ["cart", 12, 178, 1],
  ["supplies", -80, 189, 1],
  ["bench", -32, 188, 0],
  ["bench", -32, 168, 2],
  ["bench", -42, 178, 3],
  ["bench", -22, 178, 1],
  ["planter", -41, 187.4, 0],
  ["planter", -23, 187.4, 0],
  ["planter", -41, 168.6, 0],
  ["planter", -23, 168.6, 0],
  ["stall-green", -44, 204, 2],
  ["stall-red", -20, 204, 2],
  ["cart", -32, 214, 1, 0.5],
  ["pyre", 1, 177, 0],
  ["market-barricade", -40, 211, 0],
  ["market-barricade", -14, 212, 0],
  ["dead-merchant", -46, 162, 0],
  ["dead-crowd", -14, 178, 1],
  ["dead-crowd", -47, 178, 1],
  ["dead-merchant", -57, 178, 2],
  ["dead-crowd", -32, 199, 0],
  ["dead-merchant", -4, 163, 2],
  ["dead-crowd", 13, 160, 3],
  ["dead-merchant", 6, 193, 1],
  ["dead-merchant", -78, 178, 1],
  ["dead-merchant", -26, 152, 3],
  ["luggage", -20, 193, 0],
  ["dead-merchant", -26, 215, 2],
  // What the crowd dropped between the files as it fled.
  ["cart-over", -34, 159, 1, 0.4],
  ["supplies", -25, 157, 0],
  ["luggage", -30, 165, 1],
  ["dead-merchant", -39, 164, 1],
  ["supplies", 15, 169, 1],
  ["luggage", -15, 171, 2],
  ["supplies", -45, 190, 2],
  ["luggage", -48, 172, 0],
  ["cart-over", -9, 180, 1, 0.3],
  ["luggage", 6, 180, 3],
  ["dead-merchant", -20, 199, 1],
  ["stall-dead", -39, 206, 1, 0.3],
  ["supplies", -25, 208, 0],
  ["dead-merchant", -58, 184, 3],
  ["dead-merchant", 16, 187, 0],
  ["luggage", -70, 186, 1],
  ["cart", -4, 120, 0],
  ["supplies", -100, 176, 1],
  ["woodpile", -101, 162, 1],
  ["cart", 28, 137, 1],
  ["woodpile", 40, 154, 1],
  ["supplies", 40, 176, 1],
  ["bin-full", 39, 188, 1],
]

/** West of the ring: the lane of the barns, up to the rampart. */
const WEST: readonly Placement[] = [
  ...terrace("s", 196, -268, [
    "house-dead",
    "house-open",
    "barn",
    "manor-burnt",
    "house-shut",
    6,
    "shop-forge",
    "house-held",
    "house-burnt",
    "manor",
    "house-open",
  ]),
  ...terrace("n", 171, -262, ["house-burnt", "house-shut", 3, "manor-shut", "house-open", 6, "house-held", "shop-bakery", "house-dead", "barn"]),
  ...terrace("s", 162, -190, ["house-held", "manor-shut", "house-shut", 5, "house-open", "house-burnt"]),
  ...terrace("s", 138, -170, ["manor-burnt", 5, "house-shut", "house-held", "house-open"]),
  ...terrace("n", 112, -172, ["house-open", "house-held", 5, "manor"]),
  ...terrace("s", 108, -104, ["house-burnt", "shop-tavern", "house-shut"]),
]

/** North-east: the quarter under the wall of the town. */
const NORTH_EAST: readonly Placement[] = [
  ...terrace("s", 109, 24, ["shop-bakery", "house-shut", "house-open", 5, "manor-burnt", "house-held"]),
  ...terrace("n", 117, 48, ["house-dead", "house-open", 5, "manor", "shop-butcher", "house-burnt"]),
  ...terrace("s", 148, 88, ["house-held", "shop-armoury", 5, "house-shut", "house-open"]),
  ...terrace("n", 156, 88, ["house-open", "house-burnt", "house-held", 5, "manor", "house-dead"]),
  ...terrace("s", 184, 88, ["barn", "house-shut", "house-open", 5, "house-held", "manor-burnt", "house-dead"]),
  ...terrace("w", 66, 142, ["house-open", "shop-forge", "house-shut", "house-held"]),
  ...terrace("s", 208, 112, ["shop-tavern", "house-burnt", 4, "house-held", "house-open", "house-dead"]),
]

/** South of the ring, on both sides of the road from the gate. */
const SOUTH: readonly Placement[] = [
  ...terrace("n", 216, -226, ["house-open", "house-dead", "manor", "house-held", 5, "shop-bakery", "house-burnt", "house-shut", "house-open"]),
  ...terrace("s", 243, -214, [
    "house-held",
    "manor-burnt",
    "house-open",
    "house-shut",
    6,
    "barn",
    "house-dead",
    "house-held",
    6,
    "shop-tailor",
    "manor",
    "house-open",
    "house-shut",
  ]),
  ...terrace("n", 251, -200, [
    "house-shut",
    "house-open",
    6,
    "manor-shut",
    "house-held",
    "house-burnt",
    6,
    "shop-butcher",
    "house-dead",
    "house-open",
    "house-held",
    "house-shut",
  ]),
  ...terrace("s", 243, 2, [
    "house-open",
    "shop-forge",
    "house-held",
    6,
    "manor",
    "house-shut",
    "house-open",
    6,
    "house-burnt",
    "shop-bakery",
    "house-dead",
    "house-held",
  ]),
  ...terrace("n", 251, 14, [
    "house-held",
    "house-shut",
    "manor-burnt",
    6,
    "house-open",
    "house-dead",
    "house-held",
    "barn",
    6,
    "manor-shut",
    "house-shut",
    "house-open",
  ]),
]

/** Before the ramparts: the chapel and its dead, then gardens. */
const EDGES: readonly Placement[] = [
  ["chapel", -96, 281, 2],
  ["graves", -110, 272, 0],
  ["graves", -110, 280, 0],
  ["graves", -82, 272, 0],
  ["graves", -110, 288, 0],
  ...plots(-294, 214, 2, 1, 0),
  ...plots(-262, 156, 4, 1, 0),
  ...plots(-262, 226, 2, 3, 5),
  ...plots(-222, 266, 3, 1, 1),
  ...plots(-218, 274, 2, 1, 6),
  ...plots(-150, 270, 2, 2, 3),
  ...plots(-80, 68, 2, 1, 0),
  ...plots(-90, 83, 3, 1, 4),
  ...plots(-140, 104, 1, 1, 0),
  ["dead-merchant", -132, 109, 0],
  ...plots(18, 66, 2, 1, 2),
  ...plots(18, 78, 5, 1, 7),
  ...plots(18, 90, 5, 1, 0),
  ...plots(24, 268, 5, 2, 0),
  ...plots(126, 268, 2, 2, 5),
  ...plots(136, 115, 1, 1, 0),
  ...plots(128, 126, 1, 1, 0),
  ...plots(168, 172, 1, 1, 0),
  ...plots(204, 236, 3, 2, 0),
  ...plots(226, 226, 1, 1, 0),
  ["woodpile", 234, 168, 1],
  ["cart-over", 226, 235, 0, 0.4],
  ["supplies", 154, 143, 0],
  ["cart-over", 226, 176, 0],
  ["supplies", 224, 188, 2],
  ["cart", 230, 182, 1],
  ...plots(156, 142, 1, 1, 0),
  ["supplies", -312, 176, 0],
  ["cart", -304, 184, 1],
  ["supplies", -318, 214, 1],
  ["rubble-big", -222, 256, 0],
  ["woodpile", -216, 284, 0],
  ["cart", -146, 288, 0],
  ["supplies", -118, 98, 0],
  ["woodpile", -88, 80, 0],
  ["rubble-small", 124, 105, 0],
  ["woodpile", 28, 284, 1],
  ["cart", 186, 252, 0],
  ["supplies", 164, 254, 1],
  ...plots(170, 254, 2, 1, 3),
  ...plots(212, 208, 1, 1, 0),
  ...plots(250, 206, 1, 1, 1),
  ...plots(232, 164, 1, 3, 2),
]

export const MARKET: readonly Placement[] = [
  ...SQUARE,
  ...WEST,
  ...NORTH_EAST,
  ...SOUTH,
  ...EDGES,
  ["watchtower", -66, 272, 0],
  ["watchtower", 4, 272, 0],
  ["barricade", -44, 262, 0],
  ["barricade", -20, 256, 0],
  ["sandbags", -46, 250, 0],
  ["dead-crowd", -64, 252, 0],
  ["market-barricade", -60, 247, 1],
  ["dead-crowd", -8, 256, 0],
  ["dead-crowd", -12, 278, 1],
  ["stall-dead", -52, 280, 1],
  ["graves", 60, 214, 0],
  ["supplies", 100, 98, 2],
  ["cart", -40, 92, 1],
  ["cart-over", -56, 98, 0],
  ["dead-merchant", 0, 92, 0],
  ...lane(-262, -126, 166.5, 0),
  ...lane(-170, -110, 141, 2),
  ...lane(-214, -66, 247, 1),
  ...lane(-268, -150, 199, 3),
  ...lane(4, 146, 247, 3),
  ...lane(26, 104, 113, 0),
  ...lane(88, 146, 152, 5),
  ...lane(88, 164, 187.5, 2),
  ["cart-over", -148, 247, 0, 0.5],
  ["cart", -196, 166.5, 0, 0.6],
  ["cart", 72, 247, 0, -0.5],
  ["cart-over", 72, 113, 2, 0.4],
  ["market-barricade", -122, 167, 1],
  ["market-barricade", 150, 247, 1],
  ["cart", 114, 152, 2, 0.4],
  ["container-pile", 170, 190, 1],
  ["fuel-tanks", 227.5, 211, 1],
  ["truck", 176, 238, 0],
  ["hut-short", -302, 200, 1],
]

/** What lies behind the houses, by chance but always the same. */
export const MARKET_CLUTTER: readonly string[] = ["supplies", "woodpile", "cart", "bin-full", "woodpile", "rubble-small", "bench", "cart-over"]
