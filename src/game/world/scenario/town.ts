import type { SeededRandom } from '../../core/rng.ts'
import { HALF_EXTENT } from './bounds.ts'
import { BUILDING_SPECS } from './catalog.ts'
import { CELL_SIZE, GRID_SIZE } from './roads.ts'
import type { BuildingSpec, Decor, ScenarioSpec, Side } from './types.ts'

/*
 * Towns: a street grid cut into blocks, each block lined with buildings that
 * touch or leave an alley, with a yard, a park or a car park inside. One large
 * town in the middle of the map, a smaller one around every district.
 */

/** Cells from one street to the next: blocks of 64 m by 40 m. */
export const BLOCK_COLUMNS = 9
export const BLOCK_ROWS = 6
/** Gap between a building front and the pavement edge of its block. */
const SETBACK = 0.3
const ALLEY = 3
const SIDEWALK = 1.5
const PARK_CHANCE = 0.09
const CAR_PARK_CHANCE = 0.07
const TRAFFIC_LIGHT_CHANCE = 0.3
/** Most blocks left to sites, and their share of the free blocks. */
const SITE_MOST = 24
const SITE_SHARE = 0.5
/** Sites are drawn among this many free blocks nearest the middle. */
const SITE_REACH = 70

interface Settlement {
  /** Blocks of the middle town and of a district, across and down. */
  core: readonly [number, number]
  district: readonly [number, number]
  /** Gap between two neighbouring buildings. */
  gap: number
  /** Spec ids by part of town. */
  centre: readonly string[]
  outer: readonly string[]
}

const DOWNTOWN = [
  'apartment-block',
  'tower',
  'office-building',
  'office-tower',
  'bank',
  'hotel',
  'corner-shop',
  'cafe',
  'restaurant',
  'bar',
  'supermarket',
  'cinema',
  'library',
  'post-office',
]
const SUBURB = [
  'house',
  'two-storey-house',
  'townhouse',
  'semi-house',
  'cottage',
  'house',
  'bakery',
  'corner-shop',
  'repair-garage',
]
const RURAL = [
  'cottage',
  'farmhouse',
  'barn',
  'cabin',
  'house',
  'two-storey-house',
  'church',
]
const PORT = [
  'house',
  'cottage',
  'bar',
  'restaurant',
  'corner-shop',
  'warehouse',
]

export const SETTLEMENTS: Readonly<Record<string, Settlement>> = {
  city: {
    core: [11, 11],
    district: [3, 3],
    gap: 0.2,
    centre: DOWNTOWN,
    outer: SUBURB,
  },
  coast: {
    core: [7, 5],
    district: [2, 2],
    gap: 0.6,
    centre: DOWNTOWN,
    outer: PORT,
  },
  island: {
    core: [3, 3],
    district: [1, 2],
    gap: 3,
    centre: PORT,
    outer: RURAL,
  },
  desert: {
    core: [4, 3],
    district: [2, 1],
    gap: 2,
    centre: PORT,
    outer: SUBURB,
  },
  plain: {
    core: [4, 4],
    district: [2, 1],
    gap: 4,
    centre: SUBURB,
    outer: RURAL,
  },
  forest: {
    core: [3, 3],
    district: [1, 1],
    gap: 5,
    centre: RURAL,
    outer: RURAL,
  },
  snow: {
    core: [3, 3],
    district: [2, 1],
    gap: 4,
    centre: SUBURB,
    outer: RURAL,
  },
}

export interface Town {
  /** Cell of the north-west street corner, and blocks across and down. */
  i: number
  j: number
  columns: number
  rows: number
}

export interface Rect {
  minx: number
  maxx: number
  minz: number
  maxz: number
}

export const townCells = (town: Town) => ({
  fromI: town.i,
  toI: town.i + town.columns * BLOCK_COLUMNS,
  fromJ: town.j,
  toJ: town.j + town.rows * BLOCK_ROWS,
})

const overlaps = (a: Rect, b: Rect, gap = 0) =>
  a.minx < b.maxx + gap &&
  b.minx < a.maxx + gap &&
  a.minz < b.maxz + gap &&
  b.minz < a.maxz + gap

/** The town of the middle of the map, then one per district outside it. */
export function planTowns(
  biome: string,
  districts: readonly { i: number; j: number }[],
): Town[] {
  const settlement = SETTLEMENTS[biome] ?? SETTLEMENTS.city
  const around = (
    i: number,
    j: number,
    [columns, rows]: readonly [number, number],
  ): Town => ({
    // A street always runs through `(i, j)`, where the avenue arrives.
    i: i - Math.floor(columns / 2) * BLOCK_COLUMNS,
    j: j - Math.floor(rows / 2) * BLOCK_ROWS,
    columns,
    rows,
  })
  const core = around(GRID_SIZE / 2, GRID_SIZE / 2, settlement.core)
  const inner = townCells(core)
  const outside = districts.filter((district) => {
    const cells = townCells(around(district.i, district.j, settlement.district))
    return (
      cells.fromI > inner.toI ||
      cells.toI < inner.fromI ||
      cells.fromJ > inner.toJ ||
      cells.toJ < inner.fromJ
    )
  })
  return [core, ...outside.map((d) => around(d.i, d.j, settlement.district))]
}

/** World rectangle inside the streets of one block. */
export function blockRect(town: Town, column: number, row: number): Rect {
  const edge = (cell: number) => -HALF_EXTENT + cell * CELL_SIZE
  const i = town.i + column * BLOCK_COLUMNS
  const j = town.j + row * BLOCK_ROWS
  return {
    minx: edge(i + 1),
    maxx: edge(i + BLOCK_COLUMNS),
    minz: edge(j + 1),
    maxz: edge(j + BLOCK_ROWS),
  }
}

/** Every cell a rectangle touches. */
export function rectCells(rect: Rect): number[] {
  const cell = (value: number) => Math.floor((value + HALF_EXTENT) / CELL_SIZE)
  const cells: number[] = []
  for (let j = cell(rect.minz); j <= cell(rect.maxz - 0.01); j++) {
    for (let i = cell(rect.minx); i <= cell(rect.maxx - 0.01); i++) {
      cells.push(j * GRID_SIZE + i)
    }
  }
  return cells
}

export interface TownLot {
  spec: BuildingSpec
  x: number
  z: number
  side: Side
  rect: Rect
}

/** A thing standing in a yard, a park, a car park or on a pavement. */
export interface Fixture {
  kind: string
  x: number
  z: number
  /** Turn of its long side, for what has one. */
  yaw: number
}

const footprint = (
  spec: BuildingSpec,
  side: Side,
  x: number,
  z: number,
): Rect => {
  const turned = side === 'e' || side === 'w'
  const halfX = (turned ? spec.depth : spec.width) / 2
  const halfZ = (turned ? spec.width : spec.depth) / 2
  return {
    minx: x - halfX,
    maxx: x + halfX,
    minz: z - halfZ,
    maxz: z + halfZ,
  }
}

/**
 * Line the four edges of a block with buildings, north and south first. `first`
 * is put at the start of the north edge: the landmark of a district.
 */
function lineBlock(
  rng: SeededRandom,
  block: Rect,
  specs: readonly string[],
  gap: number,
  free: (rect: Rect) => boolean,
  first: string | null,
): TownLot[] {
  const lots: TownLot[] = []
  const deepest = (block.maxz - block.minz) / 2 - 1
  for (const side of ['n', 's', 'w', 'e'] as const) {
    const across = side === 'n' || side === 's'
    const end = across ? block.maxx : block.maxz
    let at = (across ? block.minx : block.minz) + SETBACK
    let until = rng.int(2, 4)
    while (at < end - 5) {
      const wanted =
        side === 'n' && first && lots.length === 0
          ? first
          : rng.pick([...specs])
      const spec = BUILDING_SPECS[wanted]
      const centre = at + spec.width / 2
      const x = across
        ? centre
        : side === 'w'
          ? block.minx + SETBACK + spec.depth / 2
          : block.maxx - SETBACK - spec.depth / 2
      const z = across
        ? side === 'n'
          ? block.minz + SETBACK + spec.depth / 2
          : block.maxz - SETBACK - spec.depth / 2
        : centre
      const rect = footprint(spec, side, x, z)
      const fits =
        (wanted === first || spec.depth <= deepest) &&
        at + spec.width <= end - SETBACK &&
        !lots.some((lot) => overlaps(lot.rect, rect, 0.05)) &&
        free(rect)
      if (!fits) {
        at += 4
        continue
      }
      lots.push({ spec, x, z, side, rect })
      until -= 1
      at += spec.width + (until === 0 ? ALLEY : gap)
      if (until === 0) until = rng.int(2, 4)
    }
  }
  return lots
}

/** Things on a regular lattice inside a block, where no building stands. */
function furnish(
  rng: SeededRandom,
  block: Rect,
  lots: readonly TownLot[],
  kinds: readonly string[],
  step: number,
  chance: number,
): Fixture[] {
  const fixtures: Fixture[] = []
  for (let x = block.minx + 6; x < block.maxx - 6; x += step) {
    for (let z = block.minz + 6; z < block.maxz - 6; z += step) {
      if (!rng.chance(chance)) continue
      const spot = { minx: x - 3, maxx: x + 3, minz: z - 3, maxz: z + 3 }
      if (lots.some((lot) => overlaps(lot.rect, spot))) continue
      fixtures.push({ kind: rng.pick([...kinds]), x, z, yaw: 0 })
    }
  }
  return fixtures
}

/** Lamps, benches, bins and the like along the pavement of a block. */
function pavementFixtures(rng: SeededRandom, block: Rect): Fixture[] {
  const fixtures: Fixture[] = []
  const out = SIDEWALK - 0.5
  const kinds = [
    'bench',
    'bin',
    'hydrant',
    'mailbox',
    'bin',
    'bus-shelter',
    'atm',
    'neon-sign',
  ]
  for (const [z, yaw] of [
    [block.minz - out, 0],
    [block.maxz + out, Math.PI],
  ] as const) {
    for (let x = block.minx + 4; x < block.maxx - 4; x += 12) {
      const lamp = Math.round((x - block.minx - 4) / 12) % 2 === 0
      if (lamp) fixtures.push({ kind: 'lamp', x, z, yaw })
      else if (rng.chance(0.35)) {
        fixtures.push({ kind: rng.pick([...kinds]), x, z, yaw })
      }
      // A traffic light at the near corner of some blocks.
      if (x === block.minx + 4 && rng.chance(TRAFFIC_LIGHT_CHANCE)) {
        fixtures.push({ kind: 'traffic-light', x: x - 4, z, yaw })
      }
      // A car left along the kerb, on the carriageway.
      if (rng.chance(0.1)) {
        fixtures.push({ kind: 'car', x: x + 5, z: z + (yaw ? 2 : -2), yaw: 0 })
      }
    }
  }
  return fixtures
}

function pavement(block: Rect, height: number): Decor[] {
  const strip = (
    minx: number,
    maxx: number,
    minz: number,
    maxz: number,
  ): Decor => ({
    kind: 'sidewalk',
    min: [minx, height - 0.1, minz],
    max: [maxx, height + 0.07, maxz],
  })
  return [
    strip(
      block.minx - SIDEWALK,
      block.maxx + SIDEWALK,
      block.minz - SIDEWALK,
      block.minz,
    ),
    strip(
      block.minx - SIDEWALK,
      block.maxx + SIDEWALK,
      block.maxz,
      block.maxz + SIDEWALK,
    ),
    strip(block.minx - SIDEWALK, block.minx, block.minz, block.maxz),
    strip(block.maxx, block.maxx + SIDEWALK, block.minz, block.maxz),
  ]
}

export interface TownPlan {
  lots: TownLot[]
  /** District index of the lots that are a landmark. */
  landmarks: Map<TownLot, number>
  fixtures: Fixture[]
  pavements: Decor[]
  /** Blocks left empty for a site. */
  sites: Rect[]
}

/**
 * Fill every block of every town.
 *
 * @param free False where a street, the line or the sea is.
 */
export function buildTowns(options: {
  rng: SeededRandom
  biome: string
  towns: readonly Town[]
  districts: readonly { i: number; j: number; scenario: ScenarioSpec }[]
  height: number
  free: (rect: Rect) => boolean
  siteRng: SeededRandom
}): TownPlan {
  const { rng, biome, towns, districts, height, free, siteRng } = options
  const settlement = SETTLEMENTS[biome] ?? SETTLEMENTS.city
  const plan: TownPlan = {
    lots: [],
    landmarks: new Map(),
    fixtures: [],
    pavements: [],
    sites: [],
  }
  const blocks = towns.flatMap((town, index) =>
    Array.from({ length: town.columns * town.rows }, (_, n) => ({
      town,
      index,
      column: n % town.columns,
      row: Math.floor(n / town.columns),
      rect: blockRect(town, n % town.columns, Math.floor(n / town.columns)),
    })),
  )

  // Landmarks claim the free block nearest their district, before the rest.
  const claimed = new Map<(typeof blocks)[number], number>()
  districts.forEach((district, index) => {
    const x = -HALF_EXTENT + district.i * CELL_SIZE
    const z = -HALF_EXTENT + district.j * CELL_SIZE
    const spec = BUILDING_SPECS[district.scenario.landmark]
    const away = (block: (typeof blocks)[number]) =>
      Math.hypot(block.rect.minx - x, block.rect.minz - z)
    const near = blocks
      .filter((block) => !claimed.has(block))
      .sort((a, b) => away(a) - away(b))
      .find((block) => {
        const lx = block.rect.minx + SETBACK + spec.width / 2
        const lz = block.rect.minz + SETBACK + spec.depth / 2
        return free(footprint(spec, 'n', lx, lz))
      })
    if (near) claimed.set(near, index)
  })

  const middle = ({ rect }: (typeof blocks)[number]) =>
    Math.hypot(rect.minx + rect.maxx, rect.minz + rect.maxz)
  const open = blocks.filter((block) => !claimed.has(block) && free(block.rect))
  const reserved = new Set(
    siteRng
      .shuffle(open.sort((a, b) => middle(a) - middle(b)).slice(0, SITE_REACH))
      .slice(0, Math.min(SITE_MOST, Math.ceil(open.length * SITE_SHARE))),
  )
  plan.sites = [...reserved].map((block) => block.rect)

  for (const block of blocks) {
    const { town, rect } = block
    const district = claimed.get(block)
    const roll = rng.next()
    if (free(rect)) plan.pavements.push(...pavement(rect, height))
    const kerb = pavementFixtures(rng, rect)
    if (reserved.has(block)) {
      plan.fixtures.push(...kerb)
      continue
    }
    if (district === undefined && roll < PARK_CHANCE) {
      plan.fixtures.push(
        ...kerb,
        ...furnish(
          rng,
          rect,
          [],
          ['tree', 'tree', 'bench', 'bush', 'park-lamp', 'campfire'],
          7,
          0.6,
        ),
      )
      continue
    }
    if (district === undefined && roll < PARK_CHANCE + CAR_PARK_CHANCE) {
      plan.fixtures.push(...kerb, ...furnish(rng, rect, [], ['car'], 7, 0.45), {
        kind: 'floodlight',
        x: rect.minx + 2,
        z: rect.minz + 2,
        yaw: 0,
      })
      continue
    }
    // Shops and towers in the inner blocks of the middle town, homes around;
    // a district keeps the buildings of its scenario among them.
    const inner =
      block.index === 0 &&
      Math.abs(block.column - (town.columns - 1) / 2) < town.columns / 4 &&
      Math.abs(block.row - (town.rows - 1) / 2) < town.rows / 4
    const scenario =
      district === undefined
        ? block.index === 0
          ? []
          : districts[(block.index - 1) % districts.length].scenario.buildings
        : districts[district].scenario.buildings
    const specs = inner ? settlement.centre : [...settlement.outer, ...scenario]
    const lots = lineBlock(
      rng,
      rect,
      specs,
      settlement.gap,
      free,
      district === undefined ? null : districts[district].scenario.landmark,
    )
    if (district !== undefined && lots.length > 0) {
      plan.landmarks.set(lots[0], district)
    }
    plan.lots.push(...lots)
    plan.fixtures.push(
      // Nothing stands in front of a door.
      ...kerb.filter(
        (thing) =>
          !lots.some(
            (lot) =>
              Math.abs(lot.x - thing.x) < 2.5 &&
              thing.z > lot.rect.minz - 2 &&
              thing.z < lot.rect.maxz + 2,
          ),
      ),
    )
    plan.fixtures.push(
      ...furnish(
        rng,
        rect,
        lots,
        ['tree', 'crate', 'barrel', 'bush', 'tree', 'burning-barrel'],
        8,
        0.35,
      ),
    )
  }
  return plan
}
