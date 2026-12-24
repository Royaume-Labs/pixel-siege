import { SeededRandom, hashSeed } from '../../core/rng.ts'
import { Collider } from '../collision/collider.ts'
import { createEnemySpawnCandidates } from '../spawn-manager.ts'
import { LOOT_SITE_COUNT, LOOT_SITES } from '../../data/loot-sites.ts'
import { StructureRegistry } from '../structures/structure-registry.ts'
import {
  DEFAULT_SEED,
  MAX_SEED_LENGTH,
  STRUCTURE_CATEGORIES,
} from '../world-constants.ts'
import { resolveThemeId, themeForSeed } from '../world-generator.ts'
import {
  OCCUPIED_PERCENT,
  PANE_GROUPS,
  PANE_PERCENT,
  litSeed,
  switchPhase,
} from './occupancy.ts'
import { BIOMES, SEA_BED, SEA_LEVEL, offshore } from './biomes.ts'
import { boundaryColliders } from './boundary.ts'
import { GROUND_BASE, HALF_EXTENT } from './bounds.ts'
import {
  createBuildingColliders,
  createDoorCollider,
  furnishBuilding,
  localFrame,
  type Placement,
} from './buildings.ts'
import {
  BLOCK_COLUMNS,
  BLOCK_ROWS,
  buildTowns,
  planTowns,
  rectCells,
  townCells,
  type Rect,
} from './town.ts'
import { patrolCars, planSites, lootCamp } from './sites.ts'
import { BUILDING_SPECS, PROP_SIZES, SCENARIOS } from './catalog.ts'
import {
  CROSSING_COLUMNS,
  RAIL_HEIGHT,
  RAIL_ROWS,
  STATION_COLUMNS,
  STATION_SETBACK,
  cellPoint,
  footpath,
  platformColliders,
  platformSide,
  stationCells,
  stations,
  trackDecor,
} from './rail.ts'
import {
  LAKE_HALF_WIDTH,
  WATER_FROM,
  WATER_LEVEL,
  WATER_TO,
  carveLake,
  gallery,
  galleryDecor,
  glassTube,
  lakeCells,
  railHeight,
} from './lake.ts'
import {
  CELL_SIZE,
  GRID_SIZE,
  STEPS,
  cellCentre,
  cellKey,
  createRoads,
} from './roads.ts'
import { CARS, carColliders, carOffset } from './train.ts'
import {
  MAX_RELIEF,
  type Pad,
  VERTEX_COUNT,
  VERTEX_SPACING,
  createTerrain,
  noise,
  roadHeights,
} from './terrain.ts'
import type {
  BuildingSpec,
  Decor,
  Doorway,
  GeneratedStructure,
  Point,
  ScenarioSpec,
  Side,
  WorldLayout,
} from './types.ts'

/** Chance that the landmark of a scenario can be entered. */
const LANDMARK_OPEN_CHANCE = 0.5
/** Share of the open buildings whose front door is shut. */
const SHUT_DOOR_PERCENT = 50
/** Chance that any other enterable building is open. */
const BUILDING_OPEN_CHANCE = 0.3
/** Chance of a rock on a free cell outside the woods. */
const MEADOW_CHANCE = 0.03
/** Rows of the two lines of districts, clear of every rail row. */
const DISTRICT_ROWS = [128, 192, 256, 320]
const LAMP_CHANCE = 0.2
/** Share of burnt and of ruined buildings and wrecks. */
const BURNT_CHANCE = 0.05
const RUINED_CHANCE = 0.07
/** Distance from the road centre to the lamp posts. */
const LAMP_OFFSET = 3.5

/** Road-grid cell under a world position. */
const cellAt = (x: number, z: number) =>
  cellKey(
    Math.floor((x + HALF_EXTENT) / CELL_SIZE),
    Math.floor((z + HALF_EXTENT) / CELL_SIZE),
  )

function createRegistry() {
  const registry = new StructureRegistry()
  for (const spec of Object.values(BUILDING_SPECS)) {
    registry.register({
      id: spec.id,
      name: spec.name,
      category: STRUCTURE_CATEGORIES.BUILDING,
      dimensions: {
        width: spec.width,
        height: spec.height,
        depth: spec.depth,
      },
    })
  }
  for (const id of ['gallery', 'glass-tube']) {
    registry.register({
      id,
      category: STRUCTURE_CATEGORIES.PROP,
      dimensions: { width: 48, height: 4.1, depth: 5 },
    })
  }
  for (const { id } of LOOT_SITES) {
    registry.register({
      id,
      category: STRUCTURE_CATEGORIES.PROP,
      dimensions: { width: CAMP_SIZE, height: 3, depth: CAMP_SIZE },
    })
  }
  registry.register({
    id: 'missile-launcher',
    category: STRUCTURE_CATEGORIES.PROP,
    dimensions: { width: 20, height: 24, depth: 18 },
  })
  registry.register({
    id: 'train-car',
    category: STRUCTURE_CATEGORIES.PROP,
    dimensions: { width: 7.6, height: 3.6, depth: 3 },
  })
  registry.register({
    id: 'platform',
    category: STRUCTURE_CATEGORIES.PROP,
    dimensions: { width: 24, height: 1, depth: 3 },
  })
  for (const [id, [width, height, depth]] of Object.entries(PROP_SIZES)) {
    registry.register({
      id,
      category: STRUCTURE_CATEGORIES.PROP,
      dimensions: { width, height, depth },
    })
  }
  return registry
}

/** A camp covers a square of free and nearly level cells. */
const CAMP_CELLS = 2
const CAMP_SIZE = CAMP_CELLS * CELL_SIZE
const CAMP_SLOPE = 1
const CAMP_ATTEMPTS = 600

function pickLootSite(rng: SeededRandom, biome: string) {
  const weigh = (site: (typeof LOOT_SITES)[number]) =>
    site.weights[biome] ?? site.weights.default
  let roll = rng.next() * LOOT_SITES.reduce((sum, s) => sum + weigh(s), 0)
  return LOOT_SITES.find((site) => (roll -= weigh(site)) < 0) ?? LOOT_SITES[0]
}

/** Side of the flattened site of the launcher, in cells. */
const LAUNCHER_CELLS = 3

/** Nearest free square around the spawn, with one clear cell on every side. */
function launcherSite(
  spawn: Point,
  free: (rect: Rect) => boolean,
): Rect | null {
  const half = (LAUNCHER_CELLS * CELL_SIZE) / 2
  const origin = {
    x: Math.floor(spawn.x / CELL_SIZE) * CELL_SIZE + CELL_SIZE / 2,
    z: Math.floor(spawn.z / CELL_SIZE) * CELL_SIZE + CELL_SIZE / 2,
  }
  const square = (x: number, z: number, side: number) => ({
    minx: x - side,
    maxx: x + side - 0.1,
    minz: z - side,
    maxz: z + side - 0.1,
  })
  for (let ring = 3; ring < 40; ring++) {
    for (let dj = -ring; dj <= ring; dj++) {
      for (let di = -ring; di <= ring; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== ring) continue
        const x = origin.x + di * CELL_SIZE
        const z = origin.z + dj * CELL_SIZE
        if (free(square(x, z, half + CELL_SIZE))) return square(x, z, half)
      }
    }
  }
  return null
}

/** The concrete plinth and the rocket with its tower; the rest is walkable. */
function launcherColliders({ x, y, z }: { x: number; y: number; z: number }) {
  return [
    { x, width: 12, height: 2.25, depth: 9 },
    { x: x + 1.6, width: 7.8, height: 24, depth: 2.6 },
  ].map((box) => Collider.fromBox({ ...box, y, z, kind: 'launcher' }))
}

/**
 * Damage a building: a ruin loses its roof and the top of its walls. A burnt
 * one keeps its shape and is darkened by the view.
 */
function weather(
  colliders: Collider[],
  condition: string,
  floor: number,
  rng: SeededRandom,
): Collider[] {
  if (condition !== 'ruined') return colliders
  return colliders.filter((collider) => {
    if (collider.kind === 'roof') return false
    const top = floor + rng.range(1.2, 3.2)
    if (collider.miny >= top) return false
    collider.maxy = Math.min(collider.maxy, top)
    return true
  })
}

/** Dark panes on the four walls of an enterable building, floor by floor. */
function windowsOf(
  spec: BuildingSpec,
  at: Placement,
  id: string | null,
): Decor[] {
  const { box } = localFrame(spec, at)
  const { width: w, depth: d, height: h } = spec
  const panes: Decor[] = []
  const pane = (u: [number, number], v: [number, number], y: number) => {
    const c = box(u, v, [y, y + 1.1], 'window')
    const on = id !== null && litSeed(`${id}:${panes.length}`, PANE_PERCENT) > 0
    panes.push({
      kind: on
        ? `window-lit-${Math.floor(switchPhase(id) * PANE_GROUPS)}`
        : 'window',
      min: [c.minx, c.miny, c.minz],
      max: [c.maxx, c.maxy, c.maxz],
    })
  }
  for (let y = 1; y + 1.4 <= h; y += 3) {
    for (let u = 0.8; u + 1 <= w - 0.6; u += 2.4) {
      // The ground floor keeps its doorway clear.
      const door = y === 1 && Math.abs(u + 0.5 - w / 2) < 1.4
      if (!door) pane([u, u + 1], [-0.04, 0], y)
      pane([u, u + 1], [d, d + 0.04], y)
    }
    for (let v = 1.2; v + 1 <= d - 0.8; v += 2.8) {
      pane([-0.04, 0], [v, v + 1], y)
      pane([w, w + 0.04], [v, v + 1], y)
    }
  }
  return panes
}

/** Leaves on top of each palm trunk. */
function palmCrowns(structures: readonly GeneratedStructure[]): Decor[] {
  return structures
    .filter((structure) => structure.definitionId === 'palm')
    .map((structure) => {
      const { minx, maxx, maxy, minz, maxz } = structure.colliders[0]
      const x = (minx + maxx) / 2
      const z = (minz + maxz) / 2
      return {
        kind: 'leaves',
        min: [x - 2, maxy - 0.3, z - 2],
        max: [x + 2, maxy + 0.3, z + 2],
      }
    })
}

/**
 * Scenario world generator: seed to scenario, road network, building lots,
 * relief and props. It produces the same `WorldGeneration` contract as the
 * legacy `WorldGenerator`, plus a `layout` record (terrain, roads, doors).
 * Every stage draws from its own seeded stream, so changing one never reshuffles
 * the others.
 */
export class ScenarioGenerator {
  readonly registry = createRegistry()

  generate(seedInput: unknown, options: { theme?: string } = {}) {
    const seedStr =
      String(seedInput || '')
        .toUpperCase()
        .slice(0, MAX_SEED_LENGTH) || DEFAULT_SEED
    const seed = hashSeed(seedStr)
    const theme = options.theme
      ? resolveThemeId(options.theme)
      : themeForSeed(seed)
    // `WORLD-DETAIL`: the first part decides the kind of world and its ground
    // plan, the second what stands on it.
    const [worldKey, detailKey = worldKey] = seedStr.split('-')
    const stream = (stage: string) =>
      new SeededRandom(hashSeed(`${worldKey}:${stage}`))
    const detail = (stage: string) =>
      new SeededRandom(hashSeed(`${detailKey}:${stage}`))
    const biome = stream('biome').pick([...BIOMES])

    // A 6 x 4 layout of places: scenarios are dealt like cards, deck after
    // deck, so that each one appears about as often.
    const scenarioStream = stream('scenario')
    const deck: ScenarioSpec[] = []
    const deal = () => {
      if (deck.length === 0) deck.push(...SCENARIOS)
      return deck.splice(scenarioStream.int(0, deck.length - 1), 1)[0]
    }
    const districtCells = CROSSING_COLUMNS.flatMap((i) =>
      DISTRICT_ROWS.map((j) => ({
        i,
        j: j + scenarioStream.int(-3, 3),
        scenario: deal(),
      })),
    )
    const scenario = districtCells[0].scenario
    const row = stream('rail').pick([...RAIL_ROWS])
    const railZ = cellCentre(row)
    const side = platformSide(row)
    const lake = stream('lake').chance(0.5)
    const reserved = new Set([
      ...stationCells(row),
      ...(lake ? lakeCells(row) : []),
    ])
    const towns = planTowns(biome.id, districtCells)
    const roads = createRoads(
      stream('roads'),
      districtCells,
      { row, crossings: CROSSING_COLUMNS },
      towns.map((town) => ({
        ...townCells(town),
        stepI: BLOCK_COLUMNS,
        stepJ: BLOCK_ROWS,
      })),
    )
    // Towns are flat, at the height of the line.
    const townRects = towns.map((town) => {
      const cells = townCells(town)
      const edge = (cell: number) => -HALF_EXTENT + cell * CELL_SIZE
      return {
        minx: edge(cells.fromI),
        maxx: edge(cells.toI + 1),
        minz: edge(cells.fromJ),
        maxz: edge(cells.toJ + 1),
        height: RAIL_HEIGHT,
      }
    })
    const townKeys = new Set(townRects.flatMap(rectCells))
    const heights = roadHeights(
      worldKey,
      roads,
      new Map([
        ...roads
          .map((road) => cellKey(road.i, road.j))
          .filter((key) => townKeys.has(key))
          .map((key) => [key, RAIL_HEIGHT] as const),
        // A crossing and the cells on both sides of it are level with the line.
        ...CROSSING_COLUMNS.flatMap((i) =>
          [-1, 0, 1].map(
            (offset) => [cellKey(i, row + offset), RAIL_HEIGHT] as const,
          ),
        ),
      ]),
    )

    const taken = new Set<number>(reserved)
    for (let i = 0; i < GRID_SIZE; i++) taken.add(cellKey(i, row))
    const roadCells = new Set(heights.keys())
    // From the inner end of each station to the network, never over the line.
    const paths = STATION_COLUMNS.map((column) => {
      const inner = cellCentre(column) < 0 ? column + 3 : column - 1
      const cells = footpath(cellKey(inner, row + side), roadCells, taken)
      for (const cell of cells) {
        if (!roadCells.has(cell)) reserved.add(cell)
      }
      return cells.map(cellPoint)
    })
    for (const cell of reserved) taken.add(cell)

    const railSide = Math.sign(railZ) || 1
    const atSea = (x: number, z: number) =>
      offshore(biome, worldKey, x, z, railSide)
    const free = (rect: Rect) =>
      rectCells(rect).every(
        (cell) => !taken.has(cell) && !roadCells.has(cell),
      ) &&
      [rect.minx, rect.maxx].every((x) =>
        [rect.minz, rect.maxz].every((z) => atSea(x, z) < -8),
      )
    const town = buildTowns({
      rng: detail('lots'),
      biome: biome.id,
      towns,
      districts: districtCells,
      height: RAIL_HEIGHT,
      free,
      siteRng: detail('site-blocks'),
    })
    const sites = planSites({
      rng: detail('sites'),
      biome: biome.id,
      blocks: town.sites,
      height: RAIL_HEIGHT,
    })
    const patrols = detail('patrols')
    for (const lot of town.lots) {
      if (lot.spec.id !== 'police-station') continue
      patrolCars(
        sites,
        patrols,
        lot,
        STEPS[lot.side],
        lot.spec.depth / 2 + 3.3,
        RAIL_HEIGHT,
      )
    }
    const lots = town.lots
    const landmarks = [...town.landmarks.keys()]
    for (const cell of townKeys) taken.add(cell)

    const spawnRoad = roads.reduce((best, road) =>
      Math.hypot(road.x, road.z) < Math.hypot(best.x, best.z) ? road : best,
    )
    const spawn = { x: spawnRoad.x, z: spawnRoad.z }
    const site = launcherSite(spawn, free)
    const siteHeight = heights.get(cellKey(spawnRoad.i, spawnRoad.j))!
    for (const cell of site ? rectCells(site) : []) taken.add(cell)

    const stationLots = stations(row).map((station) => ({
      station,
      x: station.x,
      z: railZ + side * STATION_SETBACK,
      y: RAIL_HEIGHT,
      side: (side > 0 ? 'n' : 's') as Side,
    }))
    const station = BUILDING_SPECS['train-station']
    const flat = (x: number, z: number, width: number, depth: number): Pad => ({
      minx: x - width / 2,
      maxx: x + width / 2,
      minz: z - depth / 2,
      maxz: z + depth / 2,
      height: RAIL_HEIGHT,
    })
    const terrain = createTerrain(worldKey, roads, heights, [
      ...townRects,
      ...(site ? [{ ...site, height: siteHeight }] : []),
      ...stationLots.map((at) =>
        flat(at.x, at.z, station.width, station.depth),
      ),
      // The track bed, last so nothing tilts it.
      flat(0, railZ, HALF_EXTENT * 2, CELL_SIZE),
    ])

    const structures: GeneratedStructure[] = []
    const colliders: Collider[] = boundaryColliders(
      GROUND_BASE + MAX_RELIEF + 20,
    )
    const doors: Doorway[] = []
    const chestSpots: (Point & { inside: boolean; table?: string })[] = []

    const add = (
      definitionId: string,
      at: { x: number; y: number; z: number },
      own: Collider[],
      metadata: Record<string, unknown>,
    ) => {
      const id = `${definitionId}-${structures.length}-${seed.toString(16)}`
      for (const collider of own) collider.setStructureId(id)
      structures.push(
        this.registry.create(definitionId, {
          id,
          position: at,
          colliders: own,
          metadata,
        }) as unknown as GeneratedStructure,
      )
      // The structure owns clones of the configured colliders.
      colliders.push(...structures[structures.length - 1].colliders)
      return id
    }

    const windows: Decor[] = []
    const openStream = detail('doors')
    const conditions = detail('condition')
    const conditionStream = {
      stream: conditions,
      pickCondition: () => {
        const roll = conditions.next()
        if (roll < BURNT_CHANCE) return 'burnt'
        return roll < BURNT_CHANCE + RUINED_CHANCE ? 'ruined' : 'intact'
      },
    }
    lots.forEach((lot, index) => {
      const landmark = town.landmarks.has(lots[index])
      const roll = openStream.chance(
        landmark ? LANDMARK_OPEN_CHANCE : BUILDING_OPEN_CHANCE,
      )
      const open = lot.spec.interior !== null && roll
      const at = { x: lot.x, y: RAIL_HEIGHT, z: lot.z, side: lot.side }
      const condition = conditionStream.pickCondition()
      const own = weather(
        createBuildingColliders(lot.spec, at, open),
        condition,
        at.y,
        conditionStream.stream,
      )
      // Added after the weather, which would cut the pieces down to size.
      const scene = open
        ? furnishBuilding(lot.spec, at, condition === 'ruined')
        : null
      if (scene) own.push(...scene.colliders)
      // Hashed from the lot, so no random stream moves.
      if (
        open &&
        condition !== 'ruined' &&
        hashSeed(`${detailKey}:shut:${index}`) % 100 < SHUT_DOOR_PERCENT
      ) {
        own.push(createDoorCollider(lot.spec, at))
      }
      const id = add(lot.spec.id, { x: at.x, y: at.y, z: at.z }, own, {
        open,
        landmark,
        side: lot.side,
        condition,
        ...(scene && { furnishings: scene.furnishings }),
      })
      if (open && condition !== 'ruined') {
        const occupied =
          condition === 'intact' && litSeed(id, OCCUPIED_PERCENT) > 0
        for (const pane of windowsOf(lot.spec, at, occupied ? id : null)) {
          windows.push({ ...pane, structureId: id })
        }
      }
      if (!open) return
      const { point } = localFrame(lot.spec, at)
      const middle = lot.spec.width / 2
      doors.push({
        structureId: id,
        side: lot.side,
        outside: point(middle, -1),
        inside: point(middle, 1.2),
      })
      for (const loot of lot.spec.interior!.loot) {
        chestSpots.push({
          ...point(loot.u, loot.v),
          inside: true,
        })
      }
    })

    for (const at of stationLots) {
      add(
        'platform',
        { x: at.x, y: RAIL_HEIGHT, z: at.station.z },
        platformColliders(at.station, row),
        {},
      )
      const scene = furnishBuilding(station, at)
      const id = add(
        station.id,
        { x: at.x, y: at.y, z: at.z },
        [...createBuildingColliders(station, at, true), ...scene.colliders],
        {
          open: true,
          landmark: false,
          side: at.side,
          furnishings: scene.furnishings,
        },
      )
      const { point } = localFrame(station, at)
      doors.push({
        structureId: id,
        side: at.side,
        outside: point(station.width / 2, -1),
        inside: point(station.width / 2, 1.2),
      })
      for (const loot of station.interior!.loot) {
        chestSpots.push({
          ...point(loot.u, loot.v),
          inside: true,
        })
      }
    }

    if (lake) carveLake(terrain, railZ)
    if (biome.sea !== 'none') {
      // Roads and the line stay on causeways above the water.
      const dry = new Set<number>()
      for (const road of roads) dry.add(cellKey(road.i, road.j))
      for (let iz = 0; iz < VERTEX_COUNT; iz++) {
        const z = iz * VERTEX_SPACING - HALF_EXTENT
        if (Math.abs(z - railZ) <= CELL_SIZE) continue
        for (let ix = 0; ix < VERTEX_COUNT; ix++) {
          const x = ix * VERTEX_SPACING - HALF_EXTENT
          const out = atSea(x, z)
          if (out <= 0 || dry.has(cellAt(x, z))) continue
          const index = iz * VERTEX_COUNT + ix
          const shore = Math.min(1, out / 16)
          terrain.heights[index] += (SEA_BED - terrain.heights[index]) * shore
        }
      }
    }
    for (const [id, colliders] of [
      ['gallery', gallery(railZ)],
      ['glass-tube', lake ? glassTube(railZ) : []],
    ] as const) {
      if (colliders.length === 0) continue
      add(id, { x: 0, y: RAIL_HEIGHT, z: railZ }, colliders, {})
    }

    // The shuttle starts at the west station, doors open.
    const [west, east] = stations(row)
    const cars = CARS.map((kind, index) => ({
      kind,
      offset: carOffset(index),
      structureId: add(
        'train-car',
        { x: west.x + carOffset(index), y: RAIL_HEIGHT, z: railZ },
        carColliders(kind, west.x + carOffset(index), RAIL_HEIGHT, railZ, side),
        {},
      ),
    }))

    const launcher = site && {
      x: (site.minx + site.maxx) / 2,
      y: siteHeight,
      z: (site.minz + site.maxz) / 2,
    }
    if (launcher) {
      add('missile-launcher', launcher, launcherColliders(launcher), {})
    }

    const campStream = detail('camps')
    const camps: Point[] = []
    for (
      let attempt = 0;
      attempt < CAMP_ATTEMPTS && camps.length < LOOT_SITE_COUNT;
      attempt++
    ) {
      const i = campStream.int(0, GRID_SIZE - CAMP_CELLS)
      const j = campStream.int(0, GRID_SIZE - CAMP_CELLS)
      const edge = (cell: number) => -HALF_EXTENT + cell * CELL_SIZE
      const rect = {
        minx: edge(i),
        maxx: edge(i + CAMP_CELLS),
        minz: edge(j),
        maxz: edge(j + CAMP_CELLS),
      }
      const at = { x: edge(i) + CAMP_SIZE / 2, z: edge(j) + CAMP_SIZE / 2 }
      if (!free(rect) || Math.hypot(at.x - spawn.x, at.z - spawn.z) < 40) {
        continue
      }
      if (camps.some((c) => Math.hypot(c.x - at.x, c.z - at.z) < 100)) continue
      const ground = [rect.minx, at.x, rect.maxx].flatMap((x) =>
        [rect.minz, at.z, rect.maxz].map((z) => terrain.heightAt(x, z)),
      )
      if (Math.max(...ground) - Math.min(...ground) > CAMP_SLOPE) continue
      const definition = pickLootSite(campStream, biome.id)
      camps.push(at)
      for (const cell of rectCells(rect)) taken.add(cell)
      lootCamp(sites, definition, at, (x, z) => terrain.heightAt(x, z))
      add(definition.id, { ...at, y: terrain.heightAt(at.x, at.z) }, [], {})
      chestSpots.push({ ...at, inside: false, table: definition.table })
    }

    const propStream = detail('props')
    const addProp = (kind: string, x: number, z: number, yaw = 0) => {
      const [width, height, depth] = PROP_SIZES[kind]
      const y = terrain.heightAt(x, z)
      add(
        kind,
        { x, y, z },
        [
          Collider.fromBox({
            x,
            y,
            z,
            width,
            height,
            depth,
            kind: 'prop',
            map: kind !== 'lamp',
          }),
        ],
        kind === 'wreck'
          ? { condition: propStream.chance(0.5) ? 'burnt' : 'intact', yaw }
          : { yaw },
      )
    }
    for (let j = 0; j < GRID_SIZE; j++) {
      for (let i = 0; i < GRID_SIZE; i++) {
        const key = cellKey(i, j)
        if (heights.has(key) || taken.has(key)) continue
        if (atSea(cellCentre(i), cellCentre(j)) > -6) continue
        const forest =
          noise(`${worldKey}:forest`, cellCentre(i), cellCentre(j), 96) <
          biome.wooded
        if (!propStream.chance(forest ? biome.forest : MEADOW_CHANCE)) continue
        addProp(
          forest ? biome.tree : 'rock',
          cellCentre(i) + propStream.range(-1, 1),
          cellCentre(j) + propStream.range(-1, 1),
        )
      }
    }
    // Nothing of the street stands inside a patrol car.
    const patrolled = sites.sites
      .filter((site) => site.id === 'police-patrol')
      .flatMap((site) => site.items)
    for (const { kind, x, z, yaw } of town.fixtures) {
      if (atSea(x, z) > -6) continue
      if (patrolled.some((car) => Math.hypot(car.x - x, car.z - z) < 4)) {
        continue
      }
      if (Math.hypot(x - spawn.x, z - spawn.z) < 8) continue
      addProp(kind === 'tree' ? biome.tree : kind, x, z, yaw)
    }
    for (const road of roads) {
      if (townKeys.has(cellKey(road.i, road.j))) continue
      if (road === spawnRoad || Math.abs(road.j - row) <= 1) continue
      if (!propStream.chance(LAMP_CHANCE)) continue
      // A corner of the cell is never on the carriageway of any piece.
      addProp('lamp', road.x + LAMP_OFFSET, road.z + LAMP_OFFSET)
    }

    colliders.push(...sites.colliders)

    const layout: WorldLayout = {
      biome,
      sea: biome.sea === 'none' ? null : SEA_LEVEL,
      scenerySeed: worldKey,
      halfExtent: HALF_EXTENT,
      districts: districtCells.map((at) => ({
        scenario: at.scenario,
        x: cellCentre(at.i),
        z: cellCentre(at.j),
      })),
      groundBase: GROUND_BASE,
      sites: sites.sites,
      scenario,
      terrain,
      roads,
      doors,
      rail: { z: railZ, height: RAIL_HEIGHT, stations: stations(row) },
      paths,
      train: {
        from: west.x,
        to: east.x,
        z: railZ,
        height: RAIL_HEIGHT,
        side,
        lake,
        cars,
      },
      water: lake
        ? {
            minx: WATER_FROM,
            maxx: WATER_TO,
            minz: railZ - LAKE_HALF_WIDTH,
            maxz: railZ + LAKE_HALF_WIDTH,
            level: WATER_LEVEL,
          }
        : null,
      launcher,
      decor: [
        ...trackDecor(row, (x) => railHeight(x, lake)),
        ...galleryDecor(railZ),
        ...palmCrowns(structures),
        ...town.pavements,
        ...windows,
      ],
    }
    return {
      seedStr,
      seed,
      // The legacy theme keeps lights and building colours; the biome owns
      // the ground, the roads and the sky.
      theme: {
        ...theme,
        ground: biome.ground,
        road: biome.road,
        sky: biome.sky,
        fog: biome.sky,
        fogD: 0.004,
        // Neutral daylight, so that each biome shows its own colours.
        sun: 0xfff4e0,
      },
      structures,
      colliders,
      spawn,
      chestSpots,
      enemySpawnCandidates: createEnemySpawnCandidates({
        seedStr,
        colliders,
        origin: spawn,
      }),
      keyLocations: landmarks.map((lot, index) => ({
        id: index === 0 ? 'landmark' : `landmark-${index}`,
        x: lot.x,
        z: lot.z,
      })),
      layout,
    }
  }
}
