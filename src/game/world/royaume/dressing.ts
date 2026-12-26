/*
 * The decor the game adds to the owner's map: along the house fronts, over the
 * streets and in the empty parts of the quarters. The same every time.
 */
import {
  MODELS,
  SPAWN_AT,
  ZONES,
  type ModelName,
} from '../../data/kingdom-map.ts'
import { draws, type Draws } from './builder.ts'
import type { Patch, Prop } from './plan.ts'
import { YARDS, type SetPiece } from './set-pieces.ts'

type Rect = readonly [minx: number, minz: number, maxx: number, maxz: number]

/** Side of a cell of the index of footprints. */
const CELL = 8
/** Around the lion every house is dressed; further out, one in two. */
const DENSE = 320
/** Kept free of set pieces around where a run starts. */
const ARRIVAL = 22

const AT_FOOT: readonly ModelName[] = [
  'barrel_stack',
  'crate_stack',
  'sack_pile',
  'woodpile',
  'bench',
  'wooden_bucket',
  'covered_crate',
  'ground_lantern',
  'flower_box',
  'rubble_pile',
  'ladder',
  'handcart',
  'cart_wheel',
  'apple_crate',
]
const SIGNS: readonly ModelName[] = [
  'shop_sign_tavern',
  'shop_sign_smith',
  'shop_sign_baker',
]
const KERB: readonly ModelName[] = [
  'lantern_post',
  'lantern_post',
  'banner_pole',
  'banner_pole',
  'banner_pole',
  'barrel_stack',
  'wooden_barricade',
  'broken_cart',
]

/** What stands in each quarter, and the step of the grid it is laid on. */
const QUARTERS: Record<string, readonly [number, readonly ModelName[]]> = {
  'Place du Lion': [
    7,
    [
      'banner_pole',
      'lantern_post',
      'bench',
      'stone_planter',
      'crate_stack',
      'barrel_stack',
      'sandbag_wall',
      'wooden_barricade',
      'ground_lantern',
      'rubble_pile',
      'military_tent',
      'merchant_wagon',
    ],
  ],
  'Château royal': [
    11,
    [
      'weapon_rack',
      'spear_rack',
      'war_tent',
      'banner_pole',
      'castle_flag',
      'stuck_arrows',
      'throne_brazier',
      'catapult',
      'palisade',
    ],
  ],
  Cathédrale: [
    7,
    [
      'tombstone_a',
      'tombstone_b',
      'stone_cross',
      'candle_cluster',
      'dead_tree',
      'candle_shrine',
      'angel_statue',
      'stone_planter',
      'bench',
    ],
  ],
  Cimetière: [12, ['dead_tree', 'dead_tree', 'angel_statue', 'stone_cross']],
  'Marché royal': [
    8,
    [
      'stall_fruit',
      'stall_fish',
      'stall_cloth',
      'stall_butcher',
      'basket_stack',
      'vegetable_crates',
      'crate_stack',
      'merchant_wagon',
      'tavern_tables',
    ],
  ],
  'Zone militaire A-3': [
    9,
    [
      'ammo_crates',
      'fuel_drums',
      'body_bags',
      'sandbag_wall',
      'military_tent',
      'jersey_barrier',
      'generator',
      'floodlight',
      'wrecked_jeep',
    ],
  ],
  "Base d'extraction": [
    9,
    ['ammo_crates', 'sandbag_wall', 'floodlight', 'red_supply_container'],
  ],
  'Usine des Forges': [
    9,
    [
      'pallet_stack',
      'pipe_stack',
      'coal_pile',
      'flammable_barrel',
      'crate_stack',
      'container',
      'forklift',
    ],
  ],
  'Gare Royale': [
    8,
    ['luggage_pile', 'crate_stack', 'pallet_stack', 'bench', 'handcart'],
  ],
  'Arène des tournois': [
    9,
    [
      'weapon_rack',
      'shield_stand',
      'banner_pole',
      'war_tent',
      'hay_bale',
      'barrel_stack',
    ],
  ],
  'Moulins et greniers': [
    11,
    ['hay_bale', 'sack_pile', 'hay_cart', 'handcart', 'barrel_stack'],
  ],
}

/** A vector of the model turned by quarter turns, as three.js turns it. */
function turned(x: number, z: number, turn: number): [number, number] {
  for (let k = 0; k < turn % 4; k++) [x, z] = [z, -x]
  return [x, z]
}

function footprint({ name, x, z, turn, scale }: Prop): Rect {
  const [x0, x1, , z0, z1] = MODELS[name]
  const [ax, az] = turned(x0, z0, turn)
  const [bx, bz] = turned(x1, z1, turn)
  return [
    x + Math.min(ax, bx) * scale,
    z + Math.min(az, bz) * scale,
    x + Math.max(ax, bx) * scale,
    z + Math.max(az, bz) * scale,
  ]
}

/** The footprints standing so far, to keep the decor out of them. */
function index() {
  const cells = new Map<string, Rect[]>()
  const each = (
    [x0, z0, x1, z1]: Rect,
    then: (key: string) => boolean | void,
  ) => {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
      for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++)
        if (then(`${i},${j}`)) return true
    return false
  }
  return {
    add(rect: Rect) {
      each(rect, (key) => {
        const cell = cells.get(key)
        if (cell) cell.push(rect)
        else cells.set(key, [rect])
      })
    },
    free([x0, z0, x1, z1]: Rect, margin = 0) {
      const wide: Rect = [x0 - margin, z0 - margin, x1 + margin, z1 + margin]
      return !each(wide, (key) =>
        cells
          .get(key)
          ?.some(
            ([a, b, c, d]) =>
              a < wide[2] && c > wide[0] && b < wide[3] && d > wide[1],
          ),
      )
    },
  }
}

const isHouse = (name: ModelName) =>
  name.includes('_house') || /_v\d\d$/.test(name)

export function dressKingdom(props: readonly Prop[]) {
  const taken = index()
  for (const prop of props) taken.add(footprint(prop))
  const added: Prop[] = []
  const patches: Patch[] = []

  /** Adds a prop, unless something already stands there. */
  const put = (
    name: ModelName,
    x: number,
    y: number,
    z: number,
    turn: number,
    scale = 1,
    margin: number | null = 0,
  ) => {
    const prop = { name, x, y, z, turn: turn % 4, scale, back: false }
    if (margin !== null) {
      const rect = footprint(prop)
      if (!taken.free(rect, margin)) return false
      taken.add(rect)
    }
    added.push(prop)
    return true
  }

  const facade = (house: Prop, r: Draws) => {
    const { x, y, z, turn, scale } = house
    const [x0, x1, , z0] = MODELS[house.name]
    if (x1 - x0 < 4) return
    /* `u` along the front, `out` from the wall to the back of the model. */
    const at = (u: number, out: number, name?: ModelName) => {
      const back = name ? MODELS[name][4] : 0
      const [dx, dz] = turned(u * scale, z0 * scale - out - back, turn)
      return [x + dx, z + dz] as const
    }
    const hang = (
      name: ModelName,
      u: number,
      h: number,
      out = 0.05,
      t = 0,
      margin: number | null = null,
      size = 1,
    ) => {
      const [px, pz] = at(u, out, name)
      put(name, px, y + h, pz, turn + t, size, margin)
    }
    const side = () => r.range(x0 + 1.4, x1 - 1.4)
    // Two different halves of the front, so that the heaps do not overlap.
    hang(r.pick(AT_FOOT), r.range(x0 + 1.2, -1), 0, 0.1, 0, 0)
    hang(r.pick(AT_FOOT), r.range(1, x1 - 1.2), 0, 0.1, 0, 0)
    const what = r()
    if (r() < 0.75) hang('wall_banner', side(), 2.8, 0.3, 0, null, 1.7)
    if (what < 0.25) {
      // A sign sticks out, seen from both ways down the street.
      hang(r.pick(SIGNS), side(), 2.6, 0.5, 1)
      hang('wall_lantern', x0 + 0.7, 2.2)
    } else if (what < 0.45) hang('awning', 0, 2.6)
    else if (what < 0.55) hang('boarded_window', side(), 0.8, 0.2)
    else if (what < 0.68) hang('ivy_vine', side(), 0.2)
    else if (what < 0.76) hang('balcony', 0, 3.4)
    else if (what < 0.84) hang('biohazard_poster', side(), 1.1, 0.2)
    if (r() < 0.55) hang('wall_lantern', x1 - 0.7, 2.3)
    if (r() < 0.4) hang('flower_box', side(), 1.1, 0.2)

    const [fx, fz] = turned(0, -1, turn)
    const [wx, wz] = at(0, 0)
    // Something at the kerb, and further out where the street is wide.
    for (const [out, chance] of [
      [2.5, 0.8],
      [5.5, 0.35],
    ] as const) {
      if (r() >= chance) continue
      const [px, pz] = at(side(), out)
      const name = r.pick(KERB)
      put(name, px, y, pz, turn + 1, name === 'banner_pole' ? 1.5 : 1, 0.6)
    }
    if (r() < 0.45) {
      // A garland to the house across the street, if there is one.
      for (let span = 5; span <= 24; span += 1) {
        const px = wx + fx * (span + 0.5)
        const pz = wz + fz * (span + 0.5)
        if (taken.free([px - 0.2, pz - 0.2, px + 0.2, pz + 0.2])) continue
        const [a, b] = MODELS.bunting_garland
        put(
          'bunting_garland',
          wx + (fx * span) / 2,
          y + 3.4,
          wz + (fz * span) / 2,
          turn + 1,
          span / (b - a),
          null,
        )
        break
      }
    }
  }

  props.forEach((prop, i) => {
    if (!isHouse(prop.name) || prop.back) return
    const r = draws(i + 1)
    if (Math.hypot(prop.x, prop.z) > DENSE && r() < 0.5) return
    facade(prop, r)
  })

  /** Stands a whole set piece, turned, if its ground is free. */
  const stand = (
    piece: SetPiece,
    cx: number,
    y: number,
    cz: number,
    turn: number,
  ) => {
    const parts = piece.parts.map(([name, x, z, t = 0, scale = 1]): Prop => {
      const [dx, dz] = turned(x, z, turn)
      return {
        name,
        x: cx + dx,
        y,
        z: cz + dz,
        turn: (turn + t) % 4,
        scale,
        back: false,
      }
    })
    const rects = parts.map(footprint)
    // A lane at least this wide stays open all around.
    if (!rects.every((rect) => taken.free(rect, 1.2))) return
    for (const rect of rects) taken.add(rect)
    added.push(...parts)
    // Two crossed rectangles, for a patch with a ragged outline.
    const minx = Math.min(...rects.map((rect) => rect[0])) - 1
    const minz = Math.min(...rects.map((rect) => rect[1])) - 1
    const maxx = Math.max(...rects.map((rect) => rect[2])) + 1
    const maxz = Math.max(...rects.map((rect) => rect[3])) + 1
    const { ground } = piece
    patches.push(
      { minx, minz: minz + 1.5, maxx, maxz: maxz - 1.5, y, ground },
      {
        minx: minx + 2,
        minz: minz - 1,
        maxx: maxx - 1,
        maxz: maxz + 1,
        y,
        ground,
      },
    )
  }

  ZONES.forEach(({ name, rect }, n) => {
    const yards = YARDS[name]
    if (!yards) return
    const [step, pieces] = yards
    const [x0, z0, x1, z1] = rect as unknown as Rect
    const court = name === 'Château royal'
    if (name === 'Cimetière') {
      patches.push({
        minx: x0,
        minz: z0,
        maxx: x1,
        maxz: z1,
        y: 0,
        ground: 'grass',
      })
    }
    const r = draws(2000 + n)
    for (let x = x0 + step / 2; x <= x1 - step / 2; x += step)
      for (let z = z0 + step / 2; z <= z1 - step / 2; z += step) {
        const piece = r.pick(pieces)
        const turn = r.int(0, 3)
        // The way to the throne and the ground of the arrival stay open.
        if (court && Math.abs(x) < 22) continue
        if (Math.hypot(x - SPAWN_AT.x, z - SPAWN_AT.z) < ARRIVAL) continue
        stand(piece, x, court ? 40 : 0, z, turn)
      }
  })

  ZONES.forEach(({ name, rect }, n) => {
    const quarter = QUARTERS[name]
    if (!quarter) return
    const [step, models] = quarter
    const [x0, z0, x1, z1] = rect as unknown as Rect
    // The court of the throne stands on the hill; only its middle stays open.
    const court = name === 'Château royal'
    const y = court ? 40 : 0
    const r = draws(1000 + n)
    for (let x = x0 + step / 2; x < x1; x += step)
      for (let z = z0 + step / 2; z < z1; z += step) {
        const px = x + r.range(-step / 4, step / 4)
        const pz = z + r.range(-step / 4, step / 4)
        const model = r.pick(models)
        const turn = r.int(0, 3)
        if (court ? Math.abs(px) < 14 : r() < 0.15) continue
        // Lanes between the props, and the arrival stays clear.
        // The graves of the owner's map stand close: the trees go between.
        put(model, px, y, pz, turn, 1, name === 'Cimetière' ? 0 : 1.4)
      }
  })
  return { props: added, patches }
}
