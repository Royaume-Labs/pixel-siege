/*
 * Operation Royaume: every number of the map. Metres, y up, north is -z.
 * The scale is the game's: eye at 1.64 m, body radius 0.4 m, super-jump 1.92 m.
 */
export const MAP_ID = "operation-royaume"
export const MAP_VERSION = 5

/** Half side of the class grid, and side of one of its cells. */
export const GRID_HALF = 640
export const CELL = 2
/** Half side of the square a player can reach: one kilometre across, landing zone included. */
export const PLAY = 512

export const WATER_Y = -12
export const FOUNDATION_Y = -20

/** Altitude of each floor, as the plan states them. `5` is the landing between the two castle stairs. */
export const ALTITUDE: Record<string, number> = { "1": 0, "2": 10, "3": 20, "4": 40, "5": 25, b: 0, g: 0 }

/** Above the feet of a super-jump, so that no jump clears a parapet. */
export const PARAPET: Record<string, number> = { "1": 5, "2": 4.6, "3": 5, "4": 7, "5": 3.4, b: 2.8, g: 2.8, c: 3.4 }

/** `[z, height]` of the crossroads road, from the market up to the castle. */
export const CROSSROADS: readonly (readonly [number, number])[] = [
  [80, 0],
  [30, 10],
  [6, 10],
  [-28, 20],
  [-58, 20],
  [-86, 21],
  [-152, 40],
]

/** Outline of the crossroads: it touches the two side sectors where they stand at its height. */
export const CROSSROADS_OUTLINE: readonly (readonly [number, number])[] = [
  [-44, 80],
  [-44, 24],
  [-56, 12],
  [-34, -34],
  [-26, -60],
  [-16, -98],
  [8, -108],
  [8, -152],
  [48, -152],
  [48, -108],
  [66, -100],
  [72, -64],
  [40, -22],
  [24, -2],
  [24, 22],
  [8, 34],
  [8, 80],
]

/** Thickness of a rampart. */
export const WALL = 4

export interface Rect {
  x0: number
  x1: number
  z0: number
  z1: number
}

/** A flight that rises from `from` to `to` along one axis: `n`, `s`, `e` or `w` is the way up. */
export interface Ramp extends Rect {
  up: "n" | "s" | "e" | "w"
  from: number
  to: number
  stairs?: true
}

export const RAMPS: readonly Ramp[] = [
  { x0: -292, x1: -272, z0: 110, z1: 172, up: "n", from: 0, to: 20 },
  { x0: 192, x1: 208, z0: 140, z1: 196, up: "n", from: 0, to: 10 },
  { x0: 248, x1: 260, z0: 144, z1: 200, up: "n", from: 0, to: 10, stairs: true },
  { x0: -292, x1: -220, z0: -232, z1: -216, up: "e", from: 20, to: 40, stairs: true },
  { x0: 228, x1: 244, z0: -136, z1: -76, up: "n", from: 10, to: 25, stairs: true },
  { x0: 284, x1: 300, z0: -212, z1: -152, up: "n", from: 25, to: 40, stairs: true },
]

/** Steps on both sides of the crossroads road: `[x0, x1, z0, z1]`. */
export const SIDE_STEPS: readonly (readonly [number, number, number, number])[] = [
  [-44, -26, 36, 80],
  [-10, 8, 36, 80],
  [8, 20, -152, -110],
  [36, 48, -152, -110],
]

/** Floor added to the plan where a flight lands. */
export const PATCHES: readonly (Rect & { floor: string })[] = [
  { x0: -42, x1: -22, z0: 268, z1: 304, floor: "1" },
  { x0: -44, x1: 8, z0: 80, z1: 100, floor: "1" },
  { x0: 8, x1: 48, z0: -190, z1: -152, floor: "4" },
  { x0: 22, x1: 64, z0: 6, z1: 26, floor: "2" },
  { x0: -64, x1: -26, z0: -58, z1: -40, floor: "3" },
  { x0: -292, x1: -272, z0: 80, z1: 110, floor: "3" },
  { x0: -292, x1: -272, z0: 172, z1: 184, floor: "1" },
  { x0: 192, x1: 208, z0: 124, z1: 140, floor: "2" },
  { x0: 224, x1: 260, z0: 200, z1: 216, floor: "1" },
  { x0: 240, x1: 260, z0: 124, z1: 144, floor: "2" },
  { x0: -304, x1: -292, z0: -232, z1: -216, floor: "3" },
  { x0: -220, x1: -200, z0: -248, z1: -212, floor: "4" },
  { x0: 228, x1: 244, z0: -76, z1: -64, floor: "2" },
  { x0: 228, x1: 300, z0: -152, z1: -136, floor: "5" },
  { x0: 268, x1: 300, z0: -240, z1: -212, floor: "4" },
]

/** Where the plan draws the square towers; each one moves onto the nearest rampart. */
export const TOWERS: readonly (readonly [number, number])[] = [
  [-272, -356],
  [300, -356],
  [-100, -424],
  [168, -424],
  [-228, -200],
  [316, -228],
  [-444, -84],
  [-444, 40],
  [456, -80],
  [456, 44],
  [304, 128],
  [-48, -84],
  [-336, 164],
  [-240, 268],
  [-172, 296],
  [104, 296],
  [236, 256],
  [-196, 124],
  [-108, 64],
  [68, 68],
  [84, -112],
  [-148, -136],
  [140, -148],
]
export const TOWER_HALF = 8

/** The fortified gate: its passage runs along z. */
export const GATE = { x: -32, z: 292, clear: 7.5 }

/** The great door of the castle; the building runs north from there. */
export const CASTLE = { x: 28, z: -244 }

/** Squares and yards paved over the grass. */
/** The blocks of the town, between the tarmac of their streets. A pavement runs round each. */
export const BLOCKS: readonly Rect[] = [
  { x0: 116, x1: 196, z0: -53, z1: 8.5 },
  { x0: 204, x1: 286, z0: -53, z1: 8.5 },
  { x0: 294, x1: 376, z0: -53, z1: 8.5 },
  { x0: 116, x1: 196, z0: 17.5, z1: 68 },
  { x0: 204, x1: 286, z0: 17.5, z1: 68 },
]
export const PAVEMENT = 4

export const PAVINGS: readonly (Rect & { with: "slabs" | "asphalt" })[] = [
  ...BLOCKS.flatMap((b) => [
    { ...b, z1: b.z0 + PAVEMENT, with: "slabs" as const },
    { ...b, z0: b.z1 - PAVEMENT, with: "slabs" as const },
    { x0: b.x0, x1: b.x0 + PAVEMENT, z0: b.z0 + PAVEMENT, z1: b.z1 - PAVEMENT, with: "slabs" as const },
    { x0: b.x1 - PAVEMENT, x1: b.x1, z0: b.z0 + PAVEMENT, z1: b.z1 - PAVEMENT, with: "slabs" as const },
  ]),
  // The courts behind: tarmac for those that held cars, slabs for the one that held a camp.
  { x0: 120, x1: 192, z0: -33, z1: -17, with: "asphalt" },
  { x0: 208, x1: 262, z0: -33, z1: -13, with: "asphalt" },
  { x0: 298, x1: 372, z0: -33, z1: -13, with: "asphalt" },
  { x0: 140, x1: 186, z0: 37, z1: 49, with: "asphalt" },
  { x0: 212, x1: 246, z0: 39, z1: 49, with: "asphalt" },
  // The other sides of the outer streets.
  { x0: 294, x1: 342, z0: 17.5, z1: 21.5, with: "slabs" },
  { x0: 294, x1: 342, z0: 64, z1: 68, with: "slabs" },
  { x0: 294, x1: 298, z0: 21.5, z1: 64, with: "slabs" },
  { x0: 342, x1: 432, z0: 17.5, z1: 21.5, with: "slabs" },
  { x0: 384, x1: 432, z0: 4.5, z1: 8.5, with: "slabs" },
  { x0: 384, x1: 388, z0: -60, z1: 4.5, with: "slabs" },
  { x0: 132, x1: 226, z0: -65, z1: -61, with: "slabs" },
  { x0: 246, x1: 286, z0: -65, z1: -61, with: "slabs" },
  { x0: 294, x1: 388, z0: -65, z1: -61, with: "slabs" },
  { x0: 56, x1: 108, z0: 4.5, z1: 8.5, with: "slabs" },
  { x0: 60, x1: 108, z0: 17.5, z1: 21.5, with: "slabs" },
  { x0: 104, x1: 108, z0: -52, z1: 4.5, with: "slabs" },
  { x0: 104, x1: 108, z0: 21.5, z1: 72, with: "slabs" },
  { x0: 214, x1: 286, z0: 76, z1: 80, with: "slabs" },
  { x0: 294, x1: 340, z0: 76, z1: 80, with: "slabs" },
  { x0: 294, x1: 298, z0: -118, z1: -65, with: "slabs" },
  { x0: 282, x1: 286, z0: -118, z1: -65, with: "slabs" },
  // The market: its square, the way in from the gate, then the lanes of the old town.
  { x0: -87, x1: 25, z0: 147, z1: 199, with: "slabs" },
  { x0: -50, x1: -12, z0: 199, z1: 224, with: "slabs" },
  { x0: -268, x1: -126, z0: 196, z1: 202, with: "slabs" },
  { x0: -262, x1: -126, z0: 162, z1: 171, with: "slabs" },
  { x0: -170, x1: -110, z0: 138, z1: 144, with: "slabs" },
  { x0: -150, x1: -126, z0: 108, z1: 112, with: "slabs" },
  { x0: -104, x1: -62, z0: 108, z1: 112, with: "slabs" },
  { x0: 24, x1: 106, z0: 109, z1: 117, with: "slabs" },
  { x0: 88, x1: 146, z0: 148, z1: 156, with: "slabs" },
  { x0: 88, x1: 164, z0: 184, z1: 190, with: "slabs" },
  { x0: 62.5, x1: 66, z0: 142, z1: 186, with: "slabs" },
  { x0: 78, x1: 86, z0: 128, z1: 196, with: "slabs" },
  { x0: -226, x1: -126, z0: 213, z1: 216, with: "slabs" },
  { x0: -214, x1: -62, z0: 243, z1: 251, with: "slabs" },
  { x0: 2, x1: 146, z0: 243, z1: 251, with: "slabs" },
  // The garrison: parade ground, landing pad and sheds, hangar, depot; then the yards of the works, and the car park beside the range.
  { x0: -276, x1: -208, z0: -46, z1: -17, with: "asphalt" },
  { x0: -366, x1: -288, z0: -58, z1: -18, with: "asphalt" },
  { x0: -342, x1: -306, z0: -104, z1: -70, with: "asphalt" },
  { x0: -262, x1: -212, z0: 47, z1: 98, with: "asphalt" },
  { x0: -197, x1: -107, z0: -98, z1: -19, with: "asphalt" },
  { x0: -197, x1: -171, z0: -127, z1: -98, with: "asphalt" },
  { x0: -171, x1: -120, z0: -103, z1: -98, with: "asphalt" },
  { x0: -107, x1: -79, z0: -76, z1: -44, with: "asphalt" },
  { x0: -143, x1: -124, z0: 0, z1: 39, with: "asphalt" },
  { x0: -199, x1: -174, z0: 37, z1: 46, with: "slabs" },
  { x0: -146, x1: -123.5, z0: 41, z1: 45, with: "slabs" },
  { x0: -174, x1: -146, z0: 36, z1: 47, with: "asphalt" },
  // The forecourt goes round the castle, which brings its own floors: a paving lies at one height, that of its middle.
  { x0: -24, x1: 12, z0: -244, z1: -214, with: "slabs" },
  { x0: 44, x1: 80, z0: -244, z1: -214, with: "slabs" },
  { x0: 12, x1: 44, z0: -226, z1: -214, with: "slabs" },
  { x0: 14, x1: 42, z0: -214, z1: -160, with: "slabs" },
  { x0: -42, x1: -2, z0: -262, z1: -244, with: "slabs" },
  { x0: 58, x1: 98, z0: -262, z1: -244, with: "slabs" },
  // The walk round the castle, then what leaves it: the cemetery, the glasshouse, the orchard, the old chapel.
  { x0: -48, x1: -42, z0: -406, z1: -246, with: "slabs" },
  { x0: 98, x1: 104, z0: -406, z1: -246, with: "slabs" },
  { x0: -42, x1: 98, z0: -406, z1: -400, with: "slabs" },
  { x0: 25, x1: 31, z0: -447, z1: -406, with: "slabs" },
  { x0: 77, x1: 83, z0: -415, z1: -406, with: "slabs" },
  { x0: -42, x1: -14, z0: -341, z1: -335, with: "slabs" },
  { x0: -104, x1: -48, z0: -334, z1: -329, with: "slabs" },
  { x0: 104, x1: 145, z0: -350, z1: -345, with: "slabs" },
  { x0: 145, x1: 151, z0: -362, z1: -238, with: "slabs" },
  // From the road to the gazebo, the chapel and the manors.
  { x0: -85, x1: -79, z0: -297, z1: -227, with: "slabs" },
  { x0: -153, x1: -147, z0: -264, z1: -238, with: "slabs" },
  { x0: -203, x1: -197, z0: -293, z1: -238, with: "slabs" },
  { x0: -228, x1: -203, z0: -289, z1: -283, with: "slabs" },
  { x0: 225, x1: 231, z0: -303, z1: -246, with: "slabs" },
  { x0: 231, x1: 241, z0: -303, z1: -298, with: "slabs" },
  { x0: 231, x1: 265, z0: -262, z1: -257, with: "slabs" },
  { x0: -79, x1: -73, z0: -217, z1: -193, with: "slabs" },
  { x0: -113, x1: -107, z0: -226, z1: -195, with: "slabs" },
  { x0: 89, x1: 95, z0: -215, z1: -203, with: "slabs" },
  { x0: 125, x1: 131, z0: -224, z1: -203, with: "slabs" },
]

/** The shooting range: its firing line looks north, targets rise on each lane at these distances. */
export const RANGE = {
  x: -160,
  z: 37,
  lanes: [-9, -3, 3, 9],
  distances: [10, 19, 28],
  lever: { x: -147.4, z: 41 },
}

/** Asphalt roads: control points of their centre lines. A side road starts and ends on the line of another. */
export const ROADS: readonly {
  width: number
  points: readonly (readonly [number, number])[]
}[] = [
  {
    width: 9,
    points: [
      [-32, 436],
      [-32, 380],
      [-32, 330],
      [-32, 280],
      [-32, 236],
    ],
  },
  {
    width: 9,
    points: [
      [-32, 236],
      [-66, 222],
      [-112, 196],
      [-112, 156],
      [-64, 122],
      [-24, 104],
      [-18, 84],
      [-18, 56],
      [-18, 34],
      [-10, 8],
      [6, -26],
      [22, -58],
      [28, -100],
      [28, -140],
      [28, -180],
      [28, -204],
    ],
  },
  {
    width: 8,
    points: [
      [-32, 236],
      [6, 222],
      [54, 194],
      [52, 154],
      [16, 120],
      [-10, 108],
      [-24, 104],
    ],
  },
  {
    width: 7,
    points: [
      [-112, 196],
      [-160, 208],
      [-230, 208],
      [-276, 200],
      [-282, 176],
      [-282, 130],
      [-282, 40],
      [-282, -12],
    ],
  },
  {
    width: 7,
    points: [
      [54, 194],
      [100, 214],
      [160, 226],
      [196, 218],
      [200, 196],
      [200, 168],
      [200, 132],
      [207, 110],
      [207, 92],
      [200, 72],
      [200, 13],
      [200, -57],
    ],
  },
  // The town is a grid: one main street, two others beside it, and the avenues across.
  {
    width: 9,
    points: [
      [-11.6, 13],
      [44, 13],
      [112, 13],
      [430, 13],
    ],
  },
  {
    width: 8,
    points: [
      [112, 72],
      [200, 72],
      [338, 72],
    ],
  },
  {
    width: 8,
    points: [
      [112, -57],
      [200, -57],
      [380, -57],
    ],
  },
  {
    width: 8,
    points: [
      [112, 72],
      [112, 13],
      [112, -57],
    ],
  },
  {
    width: 8,
    points: [
      [290, -57],
      [290, 13],
      [290, 98],
    ],
  },
  {
    width: 8,
    points: [
      [290, -57],
      [290, -118],
    ],
  },
  {
    width: 8,
    points: [
      [380, -57],
      [380, 13],
    ],
  },
  {
    width: 7,
    points: [
      [28, -204],
      [28, -214],
      [28, -223],
    ],
  },
  {
    width: 6,
    points: [
      [28, -204],
      [-40, -214],
      [-120, -232],
      [-190, -236],
    ],
  },
  {
    width: 6,
    points: [
      [28, -204],
      [100, -222],
      [190, -244],
      [262, -238],
    ],
  },
  // The garrison: its main street runs from the huts to the crossroads, the others cross it.
  {
    width: 7,
    points: [
      [-372, -12],
      [-282, -12],
      [-203, -12],
      [-112, -12],
      [-84, -28],
      [-56, -48],
      [-20, -44],
      [17, -46],
    ],
  },
  {
    width: 7,
    points: [
      [-282, -12],
      [-282, -64],
      [-282, -112],
      [-288, -138],
      [-302, -172],
      [-306, -212],
    ],
  },
  {
    width: 7,
    points: [
      [-372, 40],
      [-372, -12],
      [-372, -64],
    ],
  },
  {
    width: 7,
    points: [
      [-372, 40],
      [-282, 40],
      [-203, 40],
    ],
  },
  {
    width: 7,
    points: [
      [-372, -64],
      [-282, -64],
    ],
  },
  {
    width: 7,
    points: [
      [-203, 40],
      [-203, -12],
      [-203, -112],
    ],
  },
  {
    width: 7,
    points: [
      [-282, -98],
      [-203, -98],
    ],
  },
  {
    width: 6,
    points: [
      [-120, -12],
      [-120, 42],
    ],
  },
]

/** Where a squad touches the ground, and where a run starts. */
export const LANDING = { x: -32, z: 452, pad: 15 }
export const SPAWN = { x: -32, z: 440 }

export const BRIDGE: Rect = { x0: -42, x1: -22, z0: 304, z1: 384 }
/** The clearing a squad lands in: centre and radii. */
export const CLEARING = { x: -32, z: 440, rx: 78, rz: 62 }

/** Rocks that break the surface of the moat; the first one carries the watchtower. */
export const ISLANDS: readonly {
  x: number
  z: number
  r: number
  top: number
}[] = [
  { x: 62, z: 340, r: 17, top: -2 },
  { x: -150, z: 338, r: 10, top: -8 },
  { x: 330, z: 190, r: 13, top: -7 },
  { x: 292, z: 232, r: 8, top: -9 },
  { x: -372, z: -240, r: 10, top: -8 },
  { x: 508, z: 20, r: 11, top: -7 },
]

/** Waterfalls: foot on the bank, top, width, and the angle the water faces (0 is south). */
export const FALLS: readonly {
  x: number
  z: number
  top: number
  width: number
  angle: number
}[] = [
  { x: -399, z: -279, top: 36, width: 20, angle: 0.67 },
  { x: 416, z: -258, top: 42, width: 22, angle: -0.29 },
]

/** The outer world rises beyond the moat up to these peaks. */
export const WORLD_HALF = 2000
export const TREE_COUNT = 17000

/** What furnishes the landing zone: `w` along x, `d` along z, before `turn` quarter turns. */
export const PROPS: readonly {
  type: "container" | "crate" | "sandbags"
  x: number
  z: number
  w: number
  h: number
  d: number
  y?: number
  tint?: number
}[] = [
  { type: "container", x: -84, z: 436, w: 2.6, h: 2.7, d: 9, tint: 0x6d2a26 },
  { type: "container", x: -80.5, z: 437, w: 2.6, h: 2.7, d: 9, tint: 0x3d4a35 },
  { type: "container", x: -82.5, z: 436.5, w: 2.6, h: 2.7, d: 9, y: 2.7, tint: 0x4a5560 },
  { type: "container", x: 18, z: 464, w: 9, h: 2.7, d: 2.6, tint: 0x3d4a35 },
  { type: "crate", x: -58, z: 430, w: 1.6, h: 1.6, d: 1.6 },
  { type: "crate", x: -60, z: 430.4, w: 1.6, h: 1.6, d: 1.6 },
  { type: "crate", x: -59, z: 430.2, w: 1.2, h: 1.2, d: 1.2, y: 1.6 },
  { type: "crate", x: -3, z: 436, w: 1.6, h: 1.6, d: 1.6 },
  { type: "crate", x: 9, z: 446, w: 2.2, h: 1.2, d: 1.4 },
  { type: "crate", x: 9.2, z: 443, w: 1.4, h: 1.4, d: 1.4 },
  { type: "crate", x: -70, z: 458, w: 1.6, h: 1.6, d: 1.6 },
  { type: "sandbags", x: -47, z: 402, w: 9, h: 1.2, d: 1.2 },
  { type: "sandbags", x: -17, z: 402, w: 9, h: 1.2, d: 1.2 },
  { type: "sandbags", x: -10, z: 474, w: 8, h: 1.2, d: 1.2 },
  { type: "sandbags", x: -54, z: 474, w: 8, h: 1.2, d: 1.2 },
]
