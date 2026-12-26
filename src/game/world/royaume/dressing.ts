/*
 * Where the decor models stand: along the house fronts, in the courtyards
 * behind them, then quarter by quarter. Nothing is drawn from a run's seed.
 */
import { DECOR, type DecorName } from '../../data/kingdom-decor.ts'
import { draws, type Builder, type Draws } from './builder.ts'
import { CASTLE } from './ground.ts'

/** Turn that makes a model face the outside of a house front. */
const FACING = [2, 0, 3, 1] as const
/** Fronts further than this from the lion get fewer props. */
const DENSE = 300
const BARE = 520

const AT_FOOT: readonly DecorName[] = [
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
const SIGNS: readonly DecorName[] = [
  'shop_sign_tavern',
  'shop_sign_smith',
  'shop_sign_baker',
]

/** A house front, `face` as the plan numbers them. */
export function facade(
  B: Builder,
  x: number,
  z: number,
  w: number,
  d: number,
  face: number,
  seed: number,
) {
  const far = Math.hypot(x, z)
  if (far > BARE) return
  const r = draws(seed)
  const alongX = face < 2
  const sign = face % 2 === 0 ? 1 : -1
  const W = alongX ? w : d
  const D = alongX ? d : w
  const turn = FACING[face as 0 | 1 | 2 | 3]
  /* `u` along the front, `out` from the wall to the back of the model. */
  const hang = (name: DecorName, u: number, y: number, out = 0.12, t = 0) => {
    const off = (D / 2 + out + DECOR[name][4]) * sign
    if (alongX) B.put(name, x + u, z + off, turn + t, 1, y)
    else B.put(name, x + off, z + u, turn + t, 1, y)
  }
  const side = () => r.range(-W / 2 + 1.6, W / 2 - 1.6)
  const dense = far < DENSE
  hang(r.pick(AT_FOOT), side(), 0, 0.2)
  if (dense) hang(r.pick(AT_FOOT), side(), 0, 0.2)
  if (!dense) return
  const what = r() * 0.9
  if (r() < 0.55) hang('wall_banner', side(), 3.3, 0.35)
  if (what < 0.22) {
    // A sign sticks out, seen from both ways down the street.
    hang(r.pick(SIGNS), side(), 2.6, 0.55, 1)
    hang('wall_lantern', -W / 2 + 0.7, 2.2)
  } else if (what < 0.36) hang('awning', 0, 2.6)
  else if (what < 0.48) hang('boarded_window', side(), 0.8, 0.25)
  else if (what < 0.56) hang('boarded_door', side(), 0, 0.25)
  else if (what < 0.66) hang('ivy_vine', side(), 0.2)
  else if (what < 0.74) hang('balcony', 0, 3.4)
  else if (what < 0.82) hang('wall_banner', side(), 2.4, 0.3)
  else if (what < 0.87) hang('biohazard_poster', side(), 1.1, 0.25)
  if (r() < 0.6) hang('wall_lantern', W / 2 - 0.7, 2.3)
  if (r() < 0.45) hang('flower_box', side(), 1.1, 0.25)
  if (r() < 0.12) hang('litter_papers', side(), 0.08, 0.6)
}

/**
 * A stretch of street, centred on (x, z): garlands overhead and things along
 * the kerbs. The middle 4 m stay free.
 */
export function street(
  B: Builder,
  x: number,
  z: number,
  alongX: boolean,
  seed: number,
) {
  const r = draws(seed)
  const at = (
    name: DecorName,
    u: number,
    v: number,
    turn: number,
    s = 1,
    y = 0,
  ) =>
    alongX
      ? B.put(name, x + u, z + v, turn + 1, s, y)
      : B.put(name, x + v, z + u, turn, s, y)
  const what = r()
  if (what < 0.3) at('bunting_garland', 0, 0, 0, 2.1)
  else if (what < 0.45) at('clothes_line', 0, 0, 0, 2.1, 1.2)
  for (const side of [-1, 1]) {
    const u = r.range(-4, 4)
    const pick = r()
    // Nothing at a crossing: it would stand in the other street.
    const along = (alongX ? x : z) + u
    if (Math.abs(((((along - 28) % 56) + 84) % 56) - 28) < 6) continue
    if (pick < 0.3) {
      at('lantern_post', u, side * 3.4, side > 0 ? 0 : 2)
    } else if (pick < 0.42) at('banner_pole', u, side * 3.5, 0)
    else if (pick < 0.75) {
      const name = r.pick<DecorName>([
        'barrel_stack',
        'crate_stack',
        'sack_pile',
        'rubble_pile',
        'bench',
        'wooden_barricade',
        'woodpile',
      ])
      at(name, u, side * 3.2, 1)
    }
  }
  if (r() < 0.4) at('litter_papers', r.range(-4, 4), r.range(-2, 2), 0, 1, 0.08)
}

type Item = readonly [name: DecorName, x: number, z: number, turn?: number]

/* Courtyards: 24 m squares, props along the walls, the middle left open. */
const YARDS: readonly (readonly Item[])[] = [
  [
    ['well', 0, 0],
    ['vegetable_patch', -7, -7],
    ['vegetable_patch', -3, -7],
    ['tomato_trellis', -7, -10],
    ['watering_can', -5, -5],
    ['water_trough', 6, -8],
    ['chicken_coop', 8, 6, 1],
    ['hen', 6, 5],
    ['hen', 7, 3, 1],
    ['hen', 5, 7, 2],
    ['picket_fence', 3, 6, 1],
    ['picket_fence', 6, 9],
    ['clothes_line', -5, 7],
    ['barrel_stack', 9, -8],
    ['bench', -9, 2, 3],
  ],
  [
    ['forge', -7, -8, 2],
    ['anvil', -4, -6],
    ['workbench', 2, -9, 2],
    ['tool_rack', 7, -10, 2],
    ['shield_stand', 9, -6, 1],
    ['sword_display', 9, 0, 1],
    ['fire_brazier', 0, 0],
    ['coal_pile', -9, -2],
    ['wooden_bucket', -5, -4],
    ['crate_stack', -8, 8],
    ['shed', 6, 8],
    ['cart_wheel', 1, 9],
  ],
  [
    ['shed', -7, -8, 2],
    ['woodpile', 0, -10, 2],
    ['woodpile', 4, -10, 2],
    ['hay_bale', 8, -8],
    ['hay_bale', 9, -5, 1],
    ['hay_cart', 7, 4],
    ['clothes_line', -4, 2, 1],
    ['clothes_line', -1, 7],
    ['barrel_stack', -9, 8],
    ['stone_wall', 2, 10],
    ['broken_cart', -8, 0, 1],
  ],
  [
    ['war_tent', -6, -6, 2],
    ['fire_brazier', 0, 0],
    ['bench', 0, 3],
    ['bench', 3, 0, 1],
    ['sack_pile', 7, -8],
    ['covered_crate', 9, -5],
    ['wooden_barricade', 0, -11],
    ['spiked_barricade', 10, 4, 1],
    ['ground_lantern', 2, -2],
    ['rubble_pile', -8, 7],
    ['banner_pole', 7, 8],
  ],
  [
    ['red_tree', 0, 0],
    ['stone_planter', -8, -9],
    ['stone_planter', 8, -9],
    ['bench', -4, 0, 3],
    ['bench', 4, 0, 1],
    ['fountain', 6, 7],
    ['iron_street_lamp', -7, 6],
    ['candle_shrine', -9, -2, 3],
    ['tavern_tables', -5, 8],
    ['flower_box', 9, 1],
  ],
]

export function courtyard(B: Builder, x: number, z: number) {
  if (Math.hypot(x, z) > DENSE + 80) return
  const r = draws(Math.round(x * 131 + z * 17))
  const turn = r.int(0, 3)
  for (const [name, a, c, t = 0] of r.pick(YARDS)) {
    let [u, v] = [a, c]
    for (let k = 0; k < turn; k++) [u, v] = [v, -u]
    B.put(name, x + u, z + v, t + turn)
  }
  scatter(
    B,
    r,
    ['crate_stack', 'sack_pile', 'barrel_stack', 'rubble_pile', 'apple_crate'],
    [x - 11, z - 11, x + 11, z + 11],
    7,
    (a, c) => Math.max(Math.abs(a - x), Math.abs(c - z)) > 5,
  )
}

const all = (B: Builder, items: readonly Item[], scale = 1, y = 0) => {
  for (const [name, x, z, turn = 0] of items) B.put(name, x, z, turn, scale, y)
}

/** Heaps of small things inside a rectangle, none on top of another. */
function scatter(
  B: Builder,
  r: Draws,
  names: readonly DecorName[],
  [x0, z0, x1, z1]: readonly [number, number, number, number],
  count: number,
  keep: (x: number, z: number) => boolean = () => true,
) {
  const used: [number, number][] = []
  for (let i = 0; i < count * 6 && used.length < count; i++) {
    const x = r.range(x0, x1)
    const z = r.range(z0, z1)
    if (!keep(x, z) || used.some(([a, c]) => Math.hypot(x - a, z - c) < 4))
      continue
    used.push([x, z])
    B.put(r.pick(names), x, z, r.int(0, 3))
  }
}

function lionSquare(B: Builder) {
  for (const e of [-1, 1]) {
    all(B, [
      ['fountain', e * 33, 22],
      ['king_statue', e * 36, -28, e > 0 ? 1 : 3],
      ['king_statue', e * 36, 2, e > 0 ? 1 : 3],
      ['king_statue', e * 36, 46, e > 0 ? 1 : 3],
      ['stone_planter', e * 11, -19],
      ['stone_planter', e * 11, -1],
      ['bench', e * 16, -10, e > 0 ? 1 : 3],
      ['proclamation_board', e * 25, 40, e > 0 ? 1 : 3],
      ['banner_pole', e * 14, 44],
      ['banner_pole', e * 14, 56],
      ['lion_pillar', e * 9, 56],
      ['tavern_tables', e * 30, -40],
      ['spiked_barricade', e * 40, -42],
      ['merchant_wagon', e * 40, 12, e > 0 ? 1 : 3],
    ])
    B.put('candle_cluster', e * 7, -2)
  }
  all(B, [
    ['wooden_barricade', -22, 52],
    ['wooden_barricade', 22, 52],
    ['crate_stack', -41, 54],
    ['barrel_stack', 41, 54],
    ['handcart', 24, -36, 1],
    ['broken_cart', -26, 36],
    ['candle_shrine', 0, -20],
  ])
  // What the player sees first, on both sides of the way to the lion.
  all(B, [
    ['crate_stack', -9, 45],
    ['sack_pile', 10, 43, 1],
    ['ground_lantern', -6, 49],
    ['broken_cart', 12, 34, 2],
    ['rubble_pile', -11, 33, 1],
    ['ammo_crates', 8, 50, 1],
    ['litter_papers', -3, 46],
    ['litter_papers', 4, 38, 1],
  ])
  scatter(
    B,
    draws(11),
    ['rubble_pile', 'litter_papers', 'sack_pile', 'ground_lantern'],
    [-44, -44, 44, 58],
    70,
    (x, z) => Math.abs(x) > 17 || z < -24,
  )
  for (const e of [-1, 1]) {
    all(B, [
      ['military_tent', e * 27, 52, 0],
      ['ammo_crates', e * 21, 47],
      ['sandbag_wall', e * 19, 34, 1],
      ['ground_lantern', e * 19, 31],
      ['wooden_barricade', e * 24, 16, 1],
      ['fire_brazier', e * 22, 24],
      ['crate_stack', e * 29, 33],
      ['fuel_drums', e * 33, 39],
    ])
    B.glow(e * 22, 1.8, 24, 4)
    B.pool(e * 22, 0.13, 24, 10)
  }
}

function market(B: Builder) {
  const stalls: readonly DecorName[] = [
    'stall_fruit',
    'stall_fish',
    'stall_cloth',
    'stall_butcher',
    'stall_broken',
  ]
  const r = draws(12)
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 4; j++) {
      const x = 82 + i * 19
      const z = -8 + j * 20
      B.put(stalls[(i + j * 2) % stalls.length]!, x, z, j % 2 ? 2 : 0, 1.3)
      B.glow(x, 2.9, z, 2.5)
      B.pool(x, 0.13, z, 8)
      B.put(
        r.pick([
          'basket_stack',
          'vegetable_crates',
          'bread_basket',
          'fish_barrel',
          'apple_crate',
          'butcher_block',
        ]),
        x + 3.4,
        z,
        r.int(0, 3),
      )
      B.put(
        r.pick([
          'cheese_counter',
          'fabric_rolls',
          'hanging_goods',
          'sack_pile',
        ]),
        x - 3.8,
        z + (j % 2 ? 1 : -1),
        j % 2 ? 2 : 0,
      )
    }
  for (const x of [91, 129]) {
    B.put('festival_arch', x, -19, 0, 1.4)
    B.put('festival_arch', x, 68, 0, 1.4)
  }
  all(B, [
    ['market_tent', 75, 62],
    ['market_tent', 164, 62],
    ['market_tent', 164, -12],
    ['merchant_wagon', 101, 2, 1],
    ['merchant_wagon', 139, 42, 3],
    ['hay_cart', 120, 22, 1],
    ['animal_cage', 82, 30],
    ['animal_cage', 84, 32, 1],
    ['sword_display', 158, 22, 1],
    ['tavern_tables', 101, 42],
    ['tavern_tables', 139, 2],
    ['tavern_tables', 158, 42, 1],
    ['fountain', 120, 2],
  ])
  scatter(
    B,
    r,
    ['basket_stack', 'crate_stack', 'barrel_stack', 'covered_crate', 'hen'],
    [72, -18, 170, 68],
    80,
    (x, z) =>
      Math.abs(((x - 82 + 190) % 19) - 9.5) < 2.5 ||
      Math.abs(((z + 8 + 200) % 20) - 10) < 3,
  )
}

function cathedralClose(B: Builder) {
  const r = draws(13)
  const graves: readonly DecorName[] = [
    'tombstone_a',
    'tombstone_b',
    'tombstone_c',
    'tombstone_a',
    'stone_cross',
    'open_grave',
  ]
  for (const e of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 7; j++) {
        const x = -160 + e * (28 + i * 3.6) + r.range(-0.4, 0.4)
        const z = 2 + j * 5.6 + r.range(-0.6, 0.6)
        B.put(r.pick(graves), x, z, 2)
        if (r() < 0.18) B.put('candle_cluster', x + 1, z + 1.2)
      }
    // Iron around the cemetery, a gate on the side of the square.
    for (let x = 26; x <= 48; x += 3.2) {
      if (x > 34 && x < 39) continue
      B.put('iron_fence', -160 + e * x, 42)
      B.put('iron_fence', -160 + e * x, -2)
    }
    B.put('iron_gate', -160 + e * 36.5, 42)
    all(B, [
      ['mausoleum', -160 + e * 42, -14, 2],
      ['mausoleum', -160 + e * 30, -14, 2],
      ['angel_statue', -160 + e * 14, 40, 2],
      ['angel_statue', -160 + e * 36, -30, 2],
      ['nun_statue', -160 + e * 11, 32, 2],
      ['dead_tree', -160 + e * 48, 10],
      ['dead_tree', -160 + e * 48, 30, 1],
      ['dead_tree', -160 + e * 24, -44, 2],
      ['red_tree', -160 + e * 40, -46],
      ['candle_shrine', -160 + e * 9, 37, 2],
      ['gallows_lantern', -160 + e * 24, 44, e > 0 ? 2 : 0],
      ['gallows_lantern', -160 + e * 24, 20, e > 0 ? 2 : 0],
      ['stone_wall', -160 + e * 30, -60],
      ['stone_wall', -160 + e * 35, -60],
    ])
    B.put('cathedral_spire', -160 + e * 24, -58, 2, 1.6)
  }
  all(B, [
    ['fallen_bell', -148, 38, 1],
    ['fountain', -178, 36],
    ['candle_shrine', -172, 22, 3],
    ['candle_shrine', -148, 22, 1],
  ])
  for (const e of [-1, 1]) {
    for (let z = 46; z <= 60; z += 7) {
      B.put('gallows_lantern', -160 + e * 12, z, e > 0 ? 2 : 0)
      B.put('candle_cluster', -160 + e * 10, z + 2)
      B.put('tombstone_a', -160 + e * 20, z)
      B.put('stone_cross', -160 + e * 23, z + 3)
    }
    B.put('angel_statue', -160 + e * 7, 46, 2, 1.3)
  }
  scatter(
    B,
    r,
    ['rubble_pile', 'broken_cart', 'sack_pile', 'ground_lantern', 'dead_tree'],
    [-200, 42, -118, 62],
    24,
    (x) => Math.abs(x + 160) > 7,
  )
}

/** Props of a camp standing inside its walls, given its middle. */
function camp(
  B: Builder,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  seed: number,
) {
  const cx = (x0 + x1) / 2
  B.put('checkpoint_gate_a3', cx, z1 + 1, 0, 1.5)
  all(B, [
    ['checkpoint_booth', cx - 9, z1 + 3],
    ['jersey_barrier', cx - 5, z1 + 8],
    ['jersey_barrier', cx + 5, z1 + 12],
    ['traffic_cone', cx - 2, z1 + 6],
    ['traffic_cone', cx + 2, z1 + 9],
    ['biohazard_sign', cx + 8, z1 + 4],
    ['biohazard_sign', cx - 14, z1 + 4],
  ])
  for (let x = x0 + 4; x < x1 - 3; x += 3.2) {
    if (Math.abs(x - cx) < 16) continue
    B.put('razor_wire', x, z1 + 3)
    B.put('chainlink_fence', x, z1 + 6)
  }
  for (const [x, z] of [
    [x0 + 12, z1 - 8],
    [x1 - 12, z1 - 8],
    [cx - 9, (z0 + z1) / 2],
    [cx + 9, (z0 + z1) / 2 - 20],
  ] as const) {
    B.put('floodlight', x, z, 0, 1.4)
    B.glow(x, 5.6, z, 8)
    B.pool(x, 0.13, z, 18)
  }
  scatter(
    B,
    draws(seed),
    [
      'ammo_crates',
      'fuel_drums',
      'generator',
      'body_bags',
      'field_hospital_bed',
      'red_supply_container',
      'sandbag_wall',
      'flammable_barrel',
    ],
    [x0 + 4, z0 + 30, x1 - 4, z1 - 5],
    55,
    (x, z) =>
      Math.abs(x - cx) > 7 && !(x < x0 + 40 && z > z1 - 66 && z < z1 - 6),
  )
  all(B, [
    ['radio_station', cx + 12, z0 + 34],
    ['wrecked_jeep', cx - 4, z1 - 16, 1],
    ['wrecked_jeep', cx + 24, z0 + 40],
    ['military_truck', cx + 5, z0 + 34],
  ])
}

function factoryYard(B: Builder) {
  for (const x of [-362, -325, -290]) B.put('factory_building', x, 246, 2, 2)
  all(
    B,
    [
      ['factory_chimney', -372, 268],
      ['factory_chimney', -278, 268],
      ['storage_tank', -372, 326],
      ['storage_tank', -372, 340],
    ],
    1.8,
  )
  B.put('crane', -288, 334, 0, 1.6)
  B.put('catwalk_bridge', -325, 322, 0, 1.4)
  for (let i = 0; i < 4; i++) {
    B.put('container', -276, 282 + i * 9.5, 0, 1.4)
    B.put('rail_track', -300, 330 + i * 6)
    B.put('chainlink_fence', -378, 345 + i * 3.9, 1)
  }
  all(B, [
    ['boiler', -352, 324],
    ['boiler', -344, 324],
    ['pipe_elbow', -336, 322],
    ['forklift', -310, 340, 1],
    ['forklift', -346, 350, 3],
    ['locomotive', -300, 340],
  ])
  scatter(
    B,
    draws(14),
    [
      'pallet_stack',
      'pipe_stack',
      'coal_pile',
      'flammable_barrel',
      'crate_stack',
    ],
    [-370, 320, -282, 358],
    32,
    (x, z) => Math.abs(x + 300) > 5 && Math.abs(z - 330) > 4,
  )
}

function stationHall(B: Builder) {
  for (let x = -78; x <= -8; x += 10.4) {
    B.put('platform_canopy', x, 466, 0, 1.2, 1)
    B.put('bench', x + 5, 463, 2, 1, 1)
  }
  for (let x = -168; x <= 78; x += 6) B.put('rail_track', x, 486, 1)
  all(
    B,
    [
      ['station_clock', -30, 469],
      ['station_clock', -62, 469],
      ['platform_number_sign', -14, 469],
      ['platform_number_sign', -48, 469],
      ['station_sign_train', -82, 468],
      ['luggage_pile', -24, 464],
      ['luggage_pile', -44, 467, 1],
      ['luggage_pile', -58, 463, 2],
      ['luggage_pile', -72, 468, 3],
    ],
    1,
    1,
  )
  all(
    B,
    [
      ['locomotive', 30, 486, 1],
      ['abandoned_wagon', 20, 486, 1],
      ['abandoned_wagon', 10, 486, 1],
      ['abandoned_wagon', -100, 486, 1],
    ],
    1.3,
  )
  scatter(
    B,
    draws(15),
    ['luggage_pile', 'crate_stack', 'barrel_stack', 'pallet_stack', 'handcart'],
    [-165, 424, 75, 481],
    38,
    (x, z) => x < -92 || x > 2 || z < 438,
  )
  scatter(
    B,
    draws(18),
    ['container', 'pallet_stack', 'coal_pile', 'pipe_stack', 'crate_stack'],
    [-165, 492, 75, 499],
    26,
  )
  for (let x = -84; x <= 8; x += 13)
    B.put('iron_street_lamp', x, 470, 0, 1.3, 1)
}

function castleWard(B: Builder) {
  const y = CASTLE.h
  for (const e of [-1, 1]) {
    all(
      B,
      [
        ['knight_statue', e * 14, -137],
        ['brazier_pillar', e * 14, -131],
      ],
      1.4,
    )
    all(
      B,
      [
        ['throne_brazier', e * 13, -205],
        ['catapult', e * 30, -207],
        ['weapon_rack', e * 21, -212],
        ['spear_rack', e * 40, -212],
        ['war_tent', e * 52, -207],
        ['ballista', e * 66, -205],
        ['wooden_siege_tower', e * 80, -207],
        ['royal_carriage', e * 94, -206, e > 0 ? 1 : 3],
        ['palisade', e * 40, -201],
        ['castle_flag', e * 24, -201],
        ['heraldic_shield', e * 106, -212, 2],
        ['stuck_arrows', e * 58, -201],
        ['siege_ladder', e * 72, -213, 2],
      ],
      1.2,
      y,
    )
  }
}

/** Town hall and the four towers that tell the sectors apart. */
function landmarks(B: Builder) {
  for (const e of [-1, 1]) {
    all(B, [
      ['king_statue', 120 + e * 30, -66, 2],
      ['bench', 120 + e * 16, -62],
      ['banner_pole', 120 + e * 10, -60],
      ['stone_planter', 120 + e * 22, -72],
    ])
  }
  B.put('fountain', 120, -62, 0, 1.4)
  B.put('royal_carriage', 92, -68, 1)
  B.put('castle_tower', -265, 8, 2, 2.2)
  B.put('cathedral_spire', 336, -112, 2, 2.6)
  B.put('wooden_siege_tower', -224, 224, 0, 2.4)
  B.put('castle_tower', 224, -224, 2, 2.4)
}

export function quarters(B: Builder) {
  lionSquare(B)
  market(B)
  cathedralClose(B)
  camp(B, 208, 228, 322, 332, 16)
  camp(B, 390, 390, 550, 530, 17)
  factoryYard(B)
  stationHall(B)
  castleWard(B)
  landmarks(B)
}
