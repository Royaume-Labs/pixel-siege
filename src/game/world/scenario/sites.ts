import type { SeededRandom } from '../../core/rng.js'
import BOUNDS from '../../data/model-bounds.json'
import { BUILDING_PARTS, SITES, type SiteSpec } from '../../data/sites.ts'
import { Collider } from '../collision/collider.js'
import type { Rect } from './town.ts'
import type { Site, SiteItem } from './types.ts'

/*
 * What stands on the blocks a town leaves to sites: crime scenes composed by
 * hand, and themed compounds whose rooms are furnished and yards set out in
 * rows. Also the police cars in front of police stations.
 */

interface Bounds {
  set: string
  box: number[]
  solids?: number[][]
  bars?: number[][]
}

export const MODEL_BOUNDS = BOUNDS as Record<string, Bounds>

/** Quarter turns: a model front (`-z`) then faces north, west, south or east. */
type Turn = 0 | 1 | 2 | 3
const [NORTH, WEST, SOUTH, EAST] = [0, 1, 2, 3] as const

/** Every model that stands somewhere on its own. */
export const CATALOGUE = Object.entries(MODEL_BOUNDS)
  .map(([id, bounds]) => ({
    id,
    key: `${bounds.set}/${id.split('/')[1]}`,
    width: bounds.box[3] - bounds.box[0],
    height: bounds.box[4] - bounds.box[1],
    depth: bounds.box[5] - bounds.box[2],
  }))
  .filter((entry) => !BUILDING_PARTS.test(entry.key))
type Entry = (typeof CATALOGUE)[number]

const matching = (pattern: RegExp) =>
  CATALOGUE.filter((entry) => pattern.test(entry.key))

/** Every model a site or a crime scene may place. */
export function placeable(): Set<string> {
  const found = new Set<string>()
  const patterns = SITES.flatMap((site) => [
    ...(site.yard ? [site.yard] : []),
    ...(site.rooms ?? []).flatMap((r) => [r.shell, r.contents]),
  ])
  for (const pattern of [...patterns, /^37:/]) {
    for (const entry of matching(pattern)) found.add(entry.id)
  }
  return found
}

function turned([x, z]: readonly [number, number], turn: Turn) {
  if (turn === 1) return [z, -x]
  if (turn === 2) return [-x, -z]
  if (turn === 3) return [-z, x]
  return [x, z]
}

/** Footprint of a model once turned. */
const span = (entry: Entry, turn: Turn) =>
  turn % 2 ? [entry.depth, entry.width] : [entry.width, entry.depth]

export interface SitePlan {
  sites: Site[]
  colliders: Collider[]
}

/** Put `model` with the middle of its footprint at `(x, z)`, on `floor`. */
function put(
  plan: SitePlan,
  items: SiteItem[],
  model: string,
  x: number,
  floor: number,
  z: number,
  turn: Turn,
  flash = false,
) {
  const bounds = MODEL_BOUNDS[model]
  const [minx, miny, minz, maxx, , maxz] = bounds.box
  const [cx, cz] = turned([(minx + maxx) / 2, (minz + maxz) / 2], turn)
  const at = { x: x - cx, y: floor - miny, z: z - cz }
  items.push({
    model,
    ...at,
    yaw: (turn * Math.PI) / 2,
    ...(flash && bounds.bars ? { flash: true } : {}),
  })
  for (const [x0, y0, z0, x1, y1, z1] of bounds.solids ?? [bounds.box]) {
    const [ax, az] = turned([x0, z0], turn)
    const [bx, bz] = turned([x1, z1], turn)
    plan.colliders.push(
      new Collider({
        minx: at.x + Math.min(ax, bx),
        maxx: at.x + Math.max(ax, bx),
        miny: at.y + y0,
        maxy: at.y + y1,
        minz: at.z + Math.min(az, bz),
        maxz: at.z + Math.max(az, bz),
        kind: 'site',
        map: y1 - y0 > 2,
      }),
    )
  }
}

/* Crime scenes: offsets from the middle of the block, the street to the south. */

const CRIME = '37-crime-scenes-forensics/'
const CARS = '10-vehicles-civilian/'
type Spot = readonly [string, number, number, Turn?]

/** Tape around the scene, open towards the street. */
const TAPE: readonly Spot[] = [
  ...[-6.75, -2.25, 2.25, 6.75].map((x): Spot => [
    `${CRIME}police-tape-line`,
    x,
    -7,
  ]),
  ...[-6.75, 6.75].map((x): Spot => [`${CRIME}police-tape-line`, x, 7]),
  ...[-4.6, 0, 4.6].flatMap((z): Spot[] => [
    [`${CRIME}police-tape-line`, -9.2, z, WEST],
    [`${CRIME}police-tape-line`, 9.2, z, EAST],
  ]),
]

/**
 * Each variant: what is always there, then pools one model is drawn from at
 * each of the listed spots.
 */
const CRIME_SCENES: readonly {
  fixed: readonly Spot[]
  drawn: readonly [readonly string[], number, number, Turn?][]
}[] = [
  {
    // A body in the open.
    fixed: [
      ['chalk-body-outline', 0, 0],
      ['blood-pool-decal', 2.2, 0.4],
      ['forensic-evidence-markers', 0.5, 2.2],
      ['bullet-casing-scatter', -2.5, 1.5],
      ['forensic-camera-tripod', 3.5, 3],
      ['forensic-floodlight', -6, -4],
      ['forensic-field-case', 4.5, -1],
    ].map(([slug, x, z]) => [CRIME + slug, x, z] as Spot),
    drawn: [
      [[`${CRIME}covered-body-under-sheet`, `${CRIME}zipped-body-bag`], -3, -2],
      [[`${CRIME}blood-drag-trail`, `${CRIME}blood-splatter-decal`], 4, 2],
    ],
  },
  {
    // A shoot-out between cars.
    fixed: [
      [`${CRIME}bullet-casing-scatter`, 0, 1],
      [`${CRIME}bullet-casing-scatter`, -3, 3],
      [`${CRIME}blood-pool-decal`, 1.5, -1],
      [`${CRIME}forensic-evidence-markers`, 0, 4],
      [`${CRIME}bullet-hole-decal-cluster`, 0, -6.5],
      [`${CRIME}forensic-privacy-screen`, -6, 4],
    ],
    drawn: [
      [
        ['sedan', 'suv', 'van', 'police-car', 'truck-cab'].map(
          (kind) => `${CRIME}bullet-riddled-${kind}`,
        ),
        -5,
        -2,
      ],
      [
        [
          `${CRIME}sealed-car-with-slumped-driver`,
          `${CRIME}sealed-car-with-passenger-victim`,
          `${CRIME}bullet-riddled-sedan`,
          `${CRIME}bullet-riddled-suv`,
        ],
        5,
        -2,
      ],
    ],
  },
  {
    // The forensic team at work.
    fixed: [
      [`${CRIME}forensic-tent`, -3, -3],
      [`${CRIME}forensic-evidence-table`, 3, -3],
      [`${CRIME}forensic-stretcher`, 0, 1],
      [`${CRIME}covered-body-under-sheet`, -3, -3],
      [`${CRIME}forensic-field-case`, 4, -1],
      [`${CRIME}forensic-floodlight`, 6.5, -5],
      [`${CRIME}forensic-camera-tripod`, -1, 3],
      [`${CRIME}blood-pool-decal`, -2, 2],
    ],
    drawn: [
      [[`${CRIME}coroner-van`, `${CRIME}forensic-lab-van`], 14, 0],
      [
        [
          `${CRIME}forensic-privacy-screen`,
          `${CRIME}forensic-evidence-markers`,
        ],
        4,
        4,
      ],
    ],
  },
]

const RESPONDERS = [
  `${CARS}police-car`,
  `${CARS}police-van`,
  `${CARS}unmarked-police-car`,
  `${CARS}police-motorcycle`,
]

function crimeScene(
  plan: SitePlan,
  rng: SeededRandom,
  rect: Rect,
  height: number,
): SiteItem[] {
  const items: SiteItem[] = []
  const x = (rect.minx + rect.maxx) / 2
  const z = (rect.minz + rect.maxz) / 2 - 3
  const place = (model: string, dx: number, dz: number, turn: Turn = NORTH) =>
    put(plan, items, model, x + dx, height, z + dz, turn, true)
  for (const spot of TAPE) place(spot[0], spot[1], spot[2], spot[3])
  const scene = rng.pick([...CRIME_SCENES])
  for (const spot of scene.fixed) place(spot[0], spot[1], spot[2], spot[3])
  for (const [pool, dx, dz, turn] of scene.drawn) {
    place(rng.pick([...pool]), dx, dz, turn)
  }
  // Patrols parked outside the tape, along the street.
  const count = rng.int(1, 3)
  for (let index = 0; index < count; index++) {
    place(rng.pick([...RESPONDERS]), -10 + index * 8, 13, WEST)
  }
  return items
}

/* Themed compounds. */

/** Clear space around a block, between things, and in front of doors. */
const MARGIN = 2
const GAP = 1.5
const DOORSTEP = 3
const WALL = 0.35
/** Most of the yard is left to walk in. */
const YARD_FILL = 0.4
const YARD_MOST = 60
const ROOM_MOST = 14

/** Back wall first, then both sides; the middle and the front stay clear. */
function furnish(
  plan: SitePlan,
  items: SiteItem[],
  rng: SeededRandom,
  pool: readonly Entry[],
  room: Rect,
  height: number,
  ceiling: number,
) {
  const stock = rng.shuffle(pool.filter((e) => e.height <= ceiling + 0.5))
  let placed = 0
  const along = (
    length: number,
    turn: Turn,
    at: (offset: number, deep: number) => [number, number],
    reach: number,
  ) => {
    let used = 0
    let deepest = 0
    for (let index = 0; index < stock.length && placed < ROOM_MOST;) {
      const [w, d] = span(stock[index], turn)
      // On a side wall the turned footprint runs the other way.
      const [run, deep] = turn % 2 ? [d, w] : [w, d]
      if (used + run > length || deep > reach) {
        index++
        continue
      }
      const [x, z] = at(used + run / 2, deep / 2)
      put(plan, items, stock[index].id, x, height, z, turn)
      stock.splice(index, 1)
      used += run + 0.3
      deepest = Math.max(deepest, deep)
      placed++
    }
    return deepest
  }
  const width = room.maxx - room.minx
  const depth = room.maxz - room.minz
  const back = along(
    width,
    SOUTH,
    (u, v) => [room.minx + u, room.minz + v],
    depth - 1.5,
  )
  const from = room.minz + back + 0.3
  const side = (width - 1.6) / 2
  const length = room.maxz - 1 - from
  along(length, EAST, (u, v) => [room.minx + v, from + u], side)
  along(length, WEST, (u, v) => [room.maxx - v, from + u], side)
}

/** Lay `entries` in rows from `area.minz`; what does not fit is left out. */
function rows(
  entries: readonly Entry[],
  area: Rect,
  place: (entry: Entry, x: number, z: number, turn: Turn) => void,
) {
  let x = area.minx
  let z = area.minz
  let deepest = 0
  for (const entry of entries) {
    // A long hull lies along the street when it does not fit across.
    const turn = entry.depth > area.maxz - area.minz ? EAST : SOUTH
    const [w, d] = span(entry, turn)
    if (x + w > area.maxx && x > area.minx) {
      x = area.minx
      z += deepest + GAP
      deepest = 0
    }
    if (x + w > area.maxx || z + d > area.maxz) continue
    place(entry, x + w / 2, z + d / 2, turn)
    x += w + GAP
    deepest = Math.max(deepest, d)
  }
  return z + deepest
}

function compound(
  plan: SitePlan,
  rng: SeededRandom,
  site: SiteSpec,
  rect: Rect,
  height: number,
): SiteItem[] {
  const items: SiteItem[] = []
  const inner = {
    minx: rect.minx + MARGIN,
    maxx: rect.maxx - MARGIN,
    minz: rect.minz + MARGIN,
    maxz: rect.maxz - MARGIN,
  }
  if (site.fence) {
    const length =
      MODEL_BOUNDS[site.fence].box[3] - MODEL_BOUNDS[site.fence].box[0]
    for (let x = rect.minx; x + length <= rect.maxx; x += length) {
      put(
        plan,
        items,
        site.fence,
        x + length / 2,
        height,
        rect.minz + 0.6,
        SOUTH,
      )
    }
    for (let z = rect.minz + 1; z + length <= rect.maxz - 6; z += length) {
      put(
        plan,
        items,
        site.fence,
        rect.minx + 0.6,
        height,
        z + length / 2,
        EAST,
      )
      put(
        plan,
        items,
        site.fence,
        rect.maxx - 0.6,
        height,
        z + length / 2,
        WEST,
      )
    }
  }

  const rooms = rng.shuffle(
    (site.rooms ?? []).flatMap((room) => {
      const shells = matching(room.shell)
      return shells.length
        ? [{ shell: rng.pick(shells), contents: room.contents }]
        : []
    }),
  )
  // A yard keeps the front half of the block.
  const back = site.yard
    ? inner.minz + (inner.maxz - inner.minz) * 0.55
    : inner.maxz - DOORSTEP
  const shells = new Map(rooms.map((r) => [r.shell, r.contents]))
  let front = inner.minz
  if (rooms.length) {
    front = rows(
      rooms.map((r) => r.shell),
      { ...inner, maxz: Math.max(back, inner.minz + 17) },
      (shell, x, z, turn) => {
        put(plan, items, shell.id, x, height, z, turn)
        const [w, d] = span(shell, turn)
        furnish(
          plan,
          items,
          rng,
          matching(shells.get(shell)!),
          {
            minx: x - w / 2 + WALL,
            maxx: x + w / 2 - WALL,
            minz: z - d / 2 + WALL,
            maxz: z + d / 2 - WALL,
          },
          height + 0.13,
          shell.height,
        )
      },
    )
    front += DOORSTEP
  }

  if (site.yard) {
    const area = { ...inner, minz: front }
    const room = (area.maxx - area.minx) * (area.maxz - area.minz) * YARD_FILL
    const chosen: Entry[] = []
    let taken = 0
    for (const entry of rng.shuffle(matching(site.yard))) {
      if (chosen.length >= YARD_MOST) break
      const cost = (entry.width + GAP) * (entry.depth + GAP)
      if (taken + cost > room && chosen.length) continue
      chosen.push(entry)
      taken += cost
    }
    // The tallest at the back, so that nothing hides behind a building.
    chosen.sort((a, b) => b.height - a.height)
    rows(chosen, area, (entry, x, z, turn) =>
      put(plan, items, entry.id, x, height, z, turn),
    )
  }
  return items
}

/** Most crime scenes on one map; a map may have none. */
const CRIME_MOST = 2

/**
 * Deal a crime scene or two and a hand of themed sites over the free blocks.
 * @param blocks In the order they are to be filled.
 */
export function planSites(options: {
  rng: SeededRandom
  biome: string
  blocks: readonly Rect[]
  height: number
}): SitePlan {
  const { rng, biome, blocks, height } = options
  const plan: SitePlan = { sites: [], colliders: [] }
  const hand: (SiteSpec | null)[] = Array.from(
    { length: rng.int(0, CRIME_MOST) },
    () => null,
  )
  hand.push(
    ...rng.shuffle(
      SITES.filter((site) => !site.biomes || site.biomes.includes(biome)),
    ),
  )
  blocks.slice(0, hand.length).forEach((rect, index) => {
    const spec = hand[index]
    const items = spec
      ? compound(plan, rng, spec, rect, height)
      : crimeScene(plan, rng, rect, height)
    plan.sites.push({
      id: spec?.id ?? 'crime-scene',
      x: (rect.minx + rect.maxx) / 2,
      z: (rect.minz + rect.maxz) / 2,
      items,
    })
  })
  return plan
}

/** Patrol cars along the kerb in front of a police station. */
export function patrolCars(
  plan: SitePlan,
  rng: SeededRandom,
  station: { x: number; z: number },
  front: readonly [number, number],
  reach: number,
  height: number,
) {
  const items: SiteItem[] = []
  const [fx, fz] = front
  // Their long side runs along the street.
  const turn: Turn = fz
    ? rng.chance(0.5)
      ? EAST
      : WEST
    : rng.chance(0.5)
      ? NORTH
      : SOUTH
  const count = rng.int(1, 3)
  const fleet = rng.shuffle([...RESPONDERS])
  for (let index = 0; index < count; index++) {
    const along = (index - (count - 1) / 2) * 7
    put(
      plan,
      items,
      fleet[index],
      station.x + fx * reach + Math.abs(fz) * along,
      height,
      station.z + fz * reach + Math.abs(fx) * along,
      turn,
      true,
    )
  }
  plan.sites.push({ id: 'police-patrol', x: station.x, z: station.z, items })
}
