/*
 * What the fall left in the streets, as small scenes: each one tells how some
 * people ended. A scene lies along its street: x follows the road, z crosses it.
 * Every scene leaves a way of three metres for the horde; a test checks it.
 */
import type { Body, Mark, MarkKind, Placement } from "@/game/world/royaume/placements"
import { ROAD_LINES } from "@/game/world/royaume/roads"

/** `[model, x, z, yaw]`, `[kind, x, z, width, depth, yaw]` and `[x, z, yaw, pose]`, about the middle of the scene. */
interface Scene {
  things: readonly (readonly [model: string, x: number, z: number, yaw: number])[]
  marks?: readonly (readonly [kind: MarkKind, x: number, z: number, w: number, d: number, yaw: number])[]
  bodies?: readonly (readonly [x: number, z: number, yaw: number, pose: number])[]
}

const HALF = Math.PI
const SIDE = Math.PI / 2

const SCENES = {
  /** Everybody left at once, and nobody got through. */
  jam: {
    things: [
      ["wreck-red", -11, -2.4, 0.04],
      ["wreck-van", -4.6, -2.3, -0.08],
      ["wreck-taxi", 1.6, -2.6, 0.1],
      ["wreck-blue", 7.6, -2.1, -0.22],
      ["wreck-green", -7, 2.5, HALF + 0.1],
      ["wreck-cream", 4.6, 2.7, HALF - 0.12],
      ["luggage", -1.4, 2.4, 0.6],
    ],
    marks: [
      ["oil", -7.5, -2.2, 2.4, 2, 0.4],
      ["shards", -7.8, -1.6, 2, 1.6, 0],
      ["tyres", 11.5, -1.6, 2.2, 5, SIDE - 0.2],
      ["papers", -1, 1.4, 3, 3, 0.3],
      ["smear", 1.8, 0.2, 1.1, 4, 1.2],
      ["pool", 3.4, 0.5, 1.8, 1.5, 0.2],
    ],
    bodies: [
      [3.6, 0.5, 1.4, 0],
      [-9.6, 0.4, 0.3, 1],
    ],
  },
  crash: {
    things: [
      ["wreck-cream", -1.9, 1, 0.5],
      ["wreck-red", 1.8, -1.6, -1.05],
      ["sign-torn", 3, -5.3, 0.3],
    ],
    marks: [
      ["shards", 0.4, 0.2, 3.4, 3, 0.4],
      ["oil", 1, 1.2, 3.2, 2.4, 1],
      ["tyres", -6.4, 2.6, 2, 6, SIDE + 0.45],
      ["tyres", 3.6, 3.4, 2, 6, 0.5],
      ["soot", 0.4, -0.6, 3.6, 3, 0],
      ["pool", 4.4, 0.6, 1.7, 1.4, 0.8],
    ],
    bodies: [[4.4, 0.5, 2.1, 1]],
  },
  bus: {
    things: [
      ["bus-across", 0, -0.6, 0],
      ["luggage", 6.6, -2, 0.4],
      ["bin-over", -5.8, -4.9, 0.2],
    ],
    marks: [
      ["tyres", -8.6, 2, 2.4, 7, SIDE + 0.4],
      ["shards", 2.4, 2.6, 3, 1.6, 0],
      ["smear", 6.2, 0.6, 1.2, 4.6, 0.9],
      ["pool", 7.6, 1.6, 2.2, 2, 0.3],
      ["papers", 7, -1.6, 4, 4, 0.7],
      ["hand", -4.2, 3.6, 1, 1, 0.4],
    ],
    bodies: [
      [7.7, 1.6, 0.4, 0],
      [8.9, 0.1, 2.6, 1],
      [-6.9, 3.6, 1.2, 1],
    ],
  },
  /** The police held here a while. */
  blockade: {
    things: [
      ["wreck-police", -1.4, -2.9, 0.75],
      ["wreck-police", 2, 3, -0.6],
      ["barricade", -4.4, 3.4, SIDE],
      ["sandbags", 5.2, -3, SIDE],
      ["sign-stop", 6.5, 5.2, SIDE],
      ["barrier", -4.6, -4.6, SIDE + 0.12],
    ],
    marks: [
      ["cross", 7.6, 0.4, 2.4, 2.4, 0.1],
      ["splash", -6.2, 0.2, 2.4, 2, 0.3],
      ["pool", -7.4, -1.6, 2, 1.7, 1],
      ["smear", -9.2, 0.6, 1.1, 4, 1.4],
      ["shards", 0, 1, 2.4, 2, 0.5],
    ],
    bodies: [
      [-7.5, -1.5, 0.6, 1],
      [-8.4, 1.4, 2.2, 0],
      [3.3, -0.3, 1.1, 0],
    ],
  },
  blaze: {
    things: [
      ["wreck-fire", -1.6, -1.9, 0.3],
      ["wreck-van-burnt", 3.6, 2.3, 0.18],
      ["rubble-small", 6.8, 4.9, 0.4],
    ],
    marks: [
      ["soot", -1.4, -1.6, 6, 5, 0.2],
      ["soot", 3.6, 2.2, 6, 4.4, 0.5],
      ["cracks", 1, 0, 4, 4, 0.6],
      ["oil", 0.8, -3.2, 3, 2, 0.2],
    ],
    bodies: [
      [0.9, 0.5, 0.9, 1],
      [6.6, -0.8, 2, 0],
    ],
  },
  /** The army was leaving when the crowd reached the road. */
  convoy: {
    things: [
      ["lorry-burnt", -7.6, -2.6, 0.08],
      ["armoured-burnt", 2.2, -2.5, -0.12],
      ["drums", 8, 4.6, 0.3],
      ["hedgehog", -2.8, 5, 0.4],
      ["supplies", 8.6, -4.4, 0.2],
    ],
    marks: [
      ["soot", -7.4, -2.4, 8, 5, 0.1],
      ["tyres", -13.4, -1.4, 2.4, 7, SIDE + 0.1],
      ["oil", 2, -1.4, 3, 2.4, 0.3],
      ["soot", 2.4, -2.4, 6, 4.4, 0.6],
      ["smear", 6.2, 0.8, 1.2, 4.4, 1.2],
      ["splash", -1.6, 1.4, 2.4, 2, 0.4],
    ],
    bodies: [
      [6.8, 0.8, 1.3, 0],
      [-2.2, 1.2, 0.4, 1],
      [-11.6, 1.6, 2.2, 0],
    ],
  },
  /** A family that stopped to help, or to rest. */
  family: {
    things: [
      ["wreck-pickup", -1.8, -2.7, 0.14],
      ["luggage", 1.6, -2.4, 0.2],
      ["luggage", 2.9, -4.6, 1.8],
      ["bin-over", -5, -5.3, 0.6],
    ],
    marks: [
      ["pool", 2.2, -0.6, 3, 2.4, 0.3],
      ["papers", 3.2, -3, 3.6, 3, 0.2],
      ["smear", -0.6, 0.4, 1, 3.6, 1.7],
      ["rubbish", 3.6, -5, 2.6, 2.2, 0.4],
      ["hand", -1.6, -1.2, 0.9, 0.9, 0.8],
    ],
    bodies: [
      [1.6, -0.9, 1.2, 0],
      [2.6, -0.3, 1.7, 1],
      [3.3, -1.4, 0.8, 0],
    ],
  },
  /** The wounded in a row, and the ambulance that never left. */
  triage: {
    things: [
      ["wreck-ambulance", -2.4, -2.6, 0.06],
      ["barrier", 1.4, -4.6, 0.1],
      ["luggage", 6.6, -4.4, 1],
    ],
    marks: [
      ["pool", 2, -2.6, 1.6, 1.8, 0],
      ["pool", 3.6, -2.6, 1.8, 1.6, 0.4],
      ["pool", 5.2, -2.6, 1.5, 1.7, 0.9],
      ["smear", 1.6, -0.2, 1.1, 3.6, 0.3],
      ["papers", 0.6, -0.9, 2.6, 2.6, 0.5],
      ["cross", 7.4, -1.4, 1.6, 1.6, 0.1],
    ],
    bodies: [
      [2, -2.7, 0, 0],
      [3.6, -2.7, 0.1, 0],
      [5.2, -2.7, -0.1, 0],
      [0.4, 1, 1.9, 1],
    ],
  },
  poles: {
    things: [
      ["pole-down", 0.6, -3.2, 0.42],
      ["wreck-green", -4.6, -2.6, 0.3],
      ["lamp-down", 5.4, 3.6, 0.8],
      ["sign-way", -7.8, 5.1, 0],
    ],
    marks: [
      ["cracks", 0, -2.6, 4, 3, 0.4],
      ["shards", -3.6, -1.4, 2.4, 2, 0],
      ["dirt", 2.4, 3.6, 4, 3, 0.2],
      ["puddle", 4, -0.4, 4, 3, 0.7],
    ],
  },
  /** Where one was caught, and dragged. */
  crowd: {
    things: [["bin-over", 3.6, 5, 0.3]],
    marks: [
      ["pool", 0.2, 0.1, 3.4, 2.8, 0.4],
      ["smear", 3.2, 0.8, 1.2, 4.4, 1.4],
      ["smear", -2.4, -1.6, 1, 3.6, 2.4],
    ],
    bodies: [[0, 0, 0.7, 0]],
  },
  /** What fell from the fronts. */
  rubble: {
    things: [
      ["rubble-big", -1.2, -4.7, 0.2],
      ["rubble-small", 1.8, -3.2, 0.7],
      ["wreck-over", 5.4, -2.4, 0.4],
      ["rubble-small", -3.6, 5, 1.2],
    ],
    marks: [
      ["dirt", -0.6, -3.6, 7, 5, 0.1],
      ["dirt", -3, 4, 4, 3.4, 0.6],
      ["cracks", 1.8, -1, 4, 4, 0.2],
      ["shards", 5, -0.8, 3, 2, 0],
    ],
    bodies: [[0.9, -1.6, 1.8, 1]],
  },
  /** The dead were burnt here, at the start. */
  pyre: {
    things: [
      ["pyre", 0, -2.8, 0.3],
      ["wreck-van", -5.6, -2.7, 0.12],
      ["barrier", 3.4, -4.6, 0.3],
    ],
    marks: [
      ["soot", 0, -2.6, 6.4, 5.6, 0.4],
      ["smear", -2.6, -0.4, 1.2, 4.2, 1.2],
      ["smear", 2.4, 0.2, 1.1, 4.4, -0.9],
      ["splash", 3.6, -1.6, 2, 2, 0.1],
    ],
    bodies: [
      [2.6, -2.2, 1.6, 0],
      [3.4, -1.4, 1.2, 1],
      [-2.1, -0.4, 0.5, 0],
    ],
  },
  /** The last market, along the way up: people sold what they could. */
  stalls: {
    things: [
      ["stall-dead", -3.6, -5.6, 0.1],
      ["stall-burnt", 2.4, -5.8, -0.06],
      ["stall-dead", 0.4, 5.8, HALF - 0.08],
      ["cart", 5.6, 5.4, 0.7],
      ["luggage", -4.6, 4.6, 0.4],
      ["rubble-small", 6.6, -4.6, 0.4],
    ],
    marks: [
      ["rubbish", -3, -3.4, 4, 3, 0.2],
      ["rubbish", 1, 3.4, 4, 3, 1.1],
      ["soot", 2.4, -5, 5, 4.4, 0.3],
      ["pool", 0.6, -1.4, 2.2, 1.9, 0.2],
      ["smear", -1.8, 0.6, 1.2, 4.6, 1.3],
      ["papers", 4.4, 2.4, 3.4, 3, 0.6],
    ],
    bodies: [
      [0.6, -1.4, 0.7, 1],
      [-5.4, -3.4, 2.4, 0],
      [2.6, 3.6, 1.1, 0],
    ],
  },
  /** A queue of refugees, from behind. */
  refugees: {
    things: [
      ["cart", -4.4, -3.4, 0.2],
      ["luggage", -1, -4.2, 0.9],
      ["luggage", 2.4, 4.3, 0.2],
      ["cart", 5, 3.8, HALF + 0.3],
      ["bin-over", 0.6, -5.4, 0],
    ],
    marks: [
      ["papers", 0, 3, 4, 3.4, 0.3],
      ["pool", 2.6, 1.6, 2.4, 2, 0.6],
      ["splash", -2.4, -1.4, 2, 2, 0],
      ["rubbish", -1.2, -4, 3, 2.4, 0.2],
      ["hand", 0.8, -0.6, 0.9, 0.9, 0.2],
    ],
    bodies: [
      [2.6, 1.7, 1.5, 0],
      [-2.6, -1.5, 0.4, 1],
      [-0.6, 3.9, 2.1, 0],
    ],
  },
} satisfies Record<string, Scene>

type Name = keyof typeof SCENES

/** Along road `road`, at the point nearest to `x, z`; `back` turns the scene about. */
type Spot = readonly [scene: Name, road: number, x: number, z: number, back?: true]

const SPOTS: readonly Spot[] = [
  // The climb, from the market to the castle.
  ["refugees", 1, -22, 98],
  ["stalls", 1, -18, 78],
  ["crowd", 1, -18, 64],
  ["stalls", 1, -18, 50, true],
  ["bus", 1, -14, 21],
  ["family", 1, -9, 6],
  ["blaze", 1, -3, -8],
  ["pyre", 1, 6, -26, true],
  ["refugees", 1, 14, -42],
  ["blockade", 1, 22, -60],
  ["crowd", 1, 25, -78],
  ["stalls", 1, 28, -98],
  ["family", 1, 28, -116, true],
  ["blaze", 1, 28, -134],
  ["blockade", 1, 28, -158],
  // The main street of the town.
  ["blockade", 5, 36, 13],
  ["poles", 5, 54, 13],
  ["jam", 5, 82, 13],
  ["crash", 5, 112, 13],
  ["family", 5, 132, 13],
  ["jam", 5, 158, 13, true],
  ["crowd", 5, 182, 13],
  ["bus", 5, 203, 14],
  ["rubble", 5, 226, 13],
  ["triage", 5, 248, 13, true],
  ["poles", 5, 268, 13],
  ["crash", 5, 290, 13],
  ["jam", 5, 316, 13],
  ["blaze", 5, 342, 13],
  ["pyre", 5, 362, 13],
  ["blockade", 5, 384, 13, true],
  ["crowd", 5, 404, 13],
  ["bus", 5, 420, 13],
  // The south street, then the north one.
  ["rubble", 6, 134, 72],
  ["crash", 6, 158, 72, true],
  ["poles", 6, 180, 72],
  ["bus", 6, 226, 72],
  ["crowd", 6, 246, 72],
  ["family", 6, 266, 72],
  ["pyre", 6, 314, 72],
  ["rubble", 6, 330, 72, true],
  ["blaze", 7, 130, -57],
  ["triage", 7, 156, -57],
  ["crowd", 7, 178, -57],
  ["jam", 7, 220, -57],
  ["rubble", 7, 246, -57],
  ["poles", 7, 268, -57, true],
  ["crash", 7, 314, -57],
  ["family", 7, 334, -57],
  ["blockade", 7, 358, -57],
  // The avenues.
  ["poles", 8, 112, 46],
  ["pyre", 8, 112, -16],
  ["rubble", 8, 112, -31, true],
  ["jam", 4, 200, 44],
  ["triage", 4, 200, -10],
  ["crowd", 4, 200, -34],
  ["family", 9, 290, 44],
  ["blockade", 9, 290, 88],
  ["bus", 9, 290, -20],
  ["poles", 9, 290, -40, true],
  ["crowd", 10, 290, -78],
  ["blaze", 10, 290, -100],
  ["pyre", 11, 380, -20],
  ["crash", 11, 380, -40],
  // The climb, from the gate to the market.
  ["crash", 1, -37, 234],
  ["family", 1, -58, 226],
  ["crowd", 1, -77, 217],
  ["jam", 1, -97, 208],
  ["stalls", 1, -113, 194],
  ["refugees", 1, -118, 173],
  ["blaze", 1, -110, 153],
  ["triage", 1, -94, 140],
  ["pyre", 1, -75, 128],
  ["rubble", 1, -56, 118],
  ["stalls", 1, 28, -185, true],
  // The way round the market.
  ["crash", 2, -16, 231],
  ["family", 2, 4, 223],
  ["crowd", 2, 23, 214],
  ["jam", 2, 43, 204],
  ["poles", 2, 57, 188],
  ["refugees", 2, 57, 167],
  ["blaze", 2, 47, 147],
  ["triage", 2, 32, 132, true],
  ["pyre", 2, 15, 119],
  // The west road, up to the garrison.
  ["rubble", 3, -133, 202],
  ["blockade", 3, -154, 207],
  ["crash", 3, -176, 209],
  ["family", 3, -197, 209],
  ["crowd", 3, -219, 209],
  ["jam", 3, -241, 207],
  ["stalls", 3, -262, 205, true],
  ["poles", 3, -281, 194],
  ["refugees", 3, -282, 173],
  ["crowd", 3, -282, 151],
  ["blockade", 3, -282, 130],
  ["pyre", 3, -282, 108],
  ["blaze", 3, -282, 86],
  ["convoy", 3, -282, 65],
  ["crash", 3, -282, 43],
  ["refugees", 3, -282, 22],
  ["bus", 3, -282, 1],
  // The east road, up to the town.
  ["stalls", 4, 72, 203],
  ["poles", 4, 92, 211],
  ["refugees", 4, 113, 218],
  ["blaze", 4, 134, 222],
  ["triage", 4, 155, 226],
  ["pyre", 4, 177, 225],
  ["rubble", 4, 197, 217],
  ["blockade", 4, 200, 196],
  ["refugees", 4, 200, 175],
  ["bus", 4, 200, 153],
  // The west alley of the castle.
  ["pyre", 13, 21, -205],
  ["crash", 13, 0, -208],
  ["convoy", 13, -21, -211],
  ["triage", 13, -43, -215],
  ["refugees", 13, -64, -219],
  ["crowd", 13, -85, -225],
  ["family", 13, -106, -229],
  ["blaze", 13, -127, -233],
  ["pyre", 13, -148, -235],
  ["crash", 13, -170, -235],
  // The east alley of the castle.
  ["convoy", 14, 42, -208],
  ["triage", 14, 63, -213],
  ["refugees", 14, 84, -218],
  ["crowd", 14, 105, -223],
  ["family", 14, 126, -229],
  ["blaze", 14, 148, -235],
  ["pyre", 14, 169, -240],
  ["crash", 14, 190, -244],
  ["convoy", 14, 211, -244],
  ["triage", 14, 232, -242],
  ["refugees", 14, 253, -239],
  // The streets of the garrison and of the works.
  ["pyre", 15, -366, -12],
  ["triage", 15, -345, -12],
  ["blaze", 15, -323, -12],
  ["convoy", 15, -302, -12],
  ["crash", 15, -265, -12],
  ["refugees", 15, -244, -12],
  ["bus", 15, -223, -12],
  ["convoy", 15, -201, -12],
  ["crowd", 15, -179, -12],
  ["blockade", 15, -158, -11],
  ["pyre", 15, -137, -11],
  ["triage", 15, -115, -12],
  ["blaze", 15, -95, -18],
  ["convoy", 15, -79, -32],
  ["crash", 15, -62, -45],
  ["refugees", 16, -282, -25],
  ["bus", 16, -282, -46],
  ["convoy", 16, -282, -68],
  ["crowd", 16, -282, -90],
  ["blockade", 16, -282, -111],
  ["pyre", 16, -286, -132],
  ["triage", 16, -294, -152],
  ["blaze", 16, -302, -172],
  ["convoy", 16, -305, -193],
  ["crash", 17, -372, 34],
  ["refugees", 17, -372, 13],
  ["bus", 17, -372, -33],
  ["convoy", 17, -372, -54],
  ["crowd", 18, -352, 40],
  ["blockade", 18, -330, 40],
  ["pyre", 18, -309, 40],
  ["triage", 18, -261, 40],
  ["blaze", 18, -239, 40],
  ["convoy", 18, -218, 40],
  ["crash", 19, -353, -64],
  ["refugees", 19, -332, -64],
  ["bus", 19, -311, -64],
  ["convoy", 20, -203, 25],
  ["crowd", 20, -203, -34],
  ["blockade", 20, -203, -55],
  ["pyre", 20, -203, -76],
  ["triage", 20, -203, -98],
  ["blaze", 21, -262, -98],
  ["convoy", 21, -241, -98],
  ["crash", 22, -120, 9],
  ["refugees", 22, -120, 30],
  // The way up from the market.
  ["blaze", 4, 206, 104],
  ["crowd", 4, 200, 122],
]

/** Away from the roads: on the wide slabs of the crossroads and in the open. `[scene, x, z, angle]`. */
const OPEN: readonly (readonly [scene: Name, x: number, z: number, angle: number])[] = [
  ["stalls", 3, 24, 1.5],
  ["refugees", 10, 14, 0.4],
  ["triage", 14, 4, 0.3],
  ["family", 0, 60, 1.6],
  ["pyre", 1, 72, 1.7],
  ["rubble", -33, 60, 1.6],
  ["refugees", -36, 42, 1.5],
  ["stalls", -34, 26, 0.8],
  ["crowd", -42, 4, 1],
  ["blockade", -28, 2, 1.2],
  ["blaze", -24, -20, 0.9],
  ["jam", -14, -44, 0.1],
  ["triage", 34, -30, 1.1],
  ["stalls", 52, -56, 0.9],
  ["crash", 58, -76, 0.6],
  ["refugees", 50, -84, 1.3],
  ["blaze", -4, -72, 1.3],
  ["crowd", 2, -92, 1.4],
  ["family", 44, -100, 1.5],
  ["rubble", 60, -92, 0.6],
  ["stalls", 8, -56, 1.2],
  ["pyre", 36, -66, 0.4],
  ["triage", -52, 436, 0.2],
  ["crowd", 10, 420, 0.8],
  ["family", -74, 454, 0.7],
  ["crowd", -54, 470, 1.9],
  ["family", 16, 464, 1.2],
  ["crowd", 352, -146, 0.3],
  ["crowd", 262, 133, 0.2],
  ["crowd", 283, -145, 3.5],
]

export const STREET_PLACEMENTS: Placement[] = []
export const SCENE_MARKS: Mark[] = []
export const SCENE_BODIES: Body[] = []

/** Lays a scene down: `narrow` brings its sides closer. */
const lay = (name: Name, px: number, pz: number, angle: number, narrow: number) => {
  const [c, s] = [
    Math.cos(angle),
    Math.sin(angle),
  ]
  const at = (x: number, z: number) => [px + x * c + z * narrow * s, pz + z * narrow * c - x * s] as const
  const { things, marks = [], bodies = [] }: Scene = SCENES[name]
  for (const [model, x, z, yaw] of things) {
    const total = yaw + angle
    const turn = Math.round(total / SIDE)
    STREET_PLACEMENTS.push([model, ...at(x, z), ((turn % 4) + 4) % 4, total - turn * SIDE])
  }
  for (const [kind, x, z, w, d, yaw] of marks) SCENE_MARKS.push([kind, ...at(x, z), w, d, yaw + angle])
  for (const [x, z, yaw, pose] of bodies) SCENE_BODIES.push([...at(x, z), yaw + angle, pose])
}

for (const [name, x, z, angle] of OPEN) lay(name, x, z, angle, 1)
for (const [name, road, ax, az, back] of SPOTS) {
  const { line } = ROAD_LINES[road]
  const p = line.reduce((m, q) => (Math.hypot(q.x - ax, q.z - az) < Math.hypot(m.x - ax, m.z - az) ? q : m))
  // The normal lies across the road: this turn sends x along it.
  // Scenes are drawn for the main street, nine metres wide: elsewhere the sides come closer.
  lay(name, p.x, p.z, Math.atan2(p.nx, p.nz) + (back ? HALF : 0), ROAD_LINES[road].width / 9)
}
