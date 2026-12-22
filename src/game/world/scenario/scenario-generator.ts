import { SeededRandom, hashSeed } from '../../core/rng.js'
import { Collider } from '../collision/collider.js'
import { createEnemySpawnCandidates } from '../spawn-manager.js'
import { StructureRegistry } from '../structures/structure-registry.js'
import {
  DEFAULT_SEED,
  MAX_SEED_LENGTH,
  STRUCTURE_CATEGORIES,
} from '../world-constants.js'
import { resolveThemeId, themeForSeed } from '../world-generator.js'
import { BIOMES, SEA_BED, SEA_LEVEL, offshore } from './biomes.ts'
import { boundaryColliders } from './boundary.ts'
import { GROUND_BASE, HALF_EXTENT } from './bounds.ts'
import { createBuildingColliders, localFrame } from './buildings.ts'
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
  DISTRICT_RADIUS,
  GRID_SIZE,
  STEPS,
  cellCentre,
  cellKey,
  createRoads,
  inDistrict,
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
  RoadPiece,
  ScenarioSpec,
  Side,
  WorldLayout,
} from './types.ts'

/** Ground kept free between a footprint and the edge of its cells. */
const LOT_MARGIN = 2
/** Chance that the landmark of a scenario can be entered. */
const LANDMARK_OPEN_CHANCE = 0.5
/** Chance that any other enterable building is open. */
const BUILDING_OPEN_CHANCE = 0.6
/** Chance of a prop on a free cell, inside and outside the districts. */
const PROP_CHANCE = 0.3
const MEADOW_CHANCE = 0.03
/** Rows of the two lines of districts, clear of every rail row. */
const DISTRICT_ROWS = [128, 192, 256, 320]
const LAMP_CHANCE = 0.2
/** Share of burnt and of ruined buildings and wrecks. */
const BURNT_CHANCE = 0.22
const RUINED_CHANCE = 0.2
/** Distance from the road centre to the lamp posts. */
const LAMP_OFFSET = 3.5

interface Lot {
  spec: BuildingSpec
  x: number
  z: number
  side: Side
  height: number
  cells: number[]
}

/** Road-grid cell under a world position. */
const cellAt = (x: number, z: number) =>
  cellKey(
    Math.floor((x + HALF_EXTENT) / CELL_SIZE),
    Math.floor((z + HALF_EXTENT) / CELL_SIZE),
  )

/** Every way to fit `spec` with its front on a road, on still free cells. */
function findLots(
  spec: BuildingSpec,
  roads: readonly RoadPiece[],
  heights: ReadonlyMap<number, number>,
  taken: ReadonlySet<number>,
  railRow: number,
): Lot[] {
  const along = Math.ceil((spec.width + LOT_MARGIN * 2) / CELL_SIZE)
  const away = Math.ceil((spec.depth + LOT_MARGIN * 2) / CELL_SIZE)
  const lots: Lot[] = []
  for (const road of roads) {
    for (const side of Object.keys(STEPS) as Side[]) {
      // The building faces `side`, so it stands on the other side of the road.
      const [fx, fz] = STEPS[side]
      const cells: number[] = []
      let frontage = 0
      let fits = true
      for (let a = 0; a < along && fits; a++) {
        const ri = road.i + Math.abs(fz) * a
        const rj = road.j + Math.abs(fx) * a
        const height = heights.get(cellKey(ri, rj))
        if (height === undefined || rj === railRow) fits = false
        else frontage += height / along
        for (let b = 1; b <= away && fits; b++) {
          const i = ri - fx * b
          const j = rj - fz * b
          const key = cellKey(i, j)
          if (
            i < 0 ||
            j < 0 ||
            i >= GRID_SIZE ||
            j >= GRID_SIZE ||
            heights.has(key) ||
            taken.has(key)
          ) {
            fits = false
          } else cells.push(key)
        }
      }
      if (!fits) continue
      const span = ((along - 1) * CELL_SIZE) / 2
      const set = CELL_SIZE / 2 + LOT_MARGIN + spec.depth / 2
      lots.push({
        spec,
        x: road.x + Math.abs(fz) * span - fx * set,
        z: road.z + Math.abs(fx) * span - fz * set,
        side,
        height: frontage,
        cells,
      })
    }
  }
  return lots
}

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
    const theme = (
      options.theme ? resolveThemeId(options.theme) : themeForSeed(seed)
    ) as { id: string }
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
    const roads = createRoads(stream('roads'), districtCells, {
      row,
      crossings: CROSSING_COLUMNS,
      blocked: reserved,
    })
    const heights = roadHeights(
      worldKey,
      roads,
      // A crossing and the cells on both sides of it are level with the line.
      new Map(
        CROSSING_COLUMNS.flatMap((i) =>
          [-1, 0, 1].map((offset) => [cellKey(i, row + offset), RAIL_HEIGHT]),
        ),
      ),
    )

    const lotStream = detail('lots')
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
    const lots: Lot[] = []
    const landmarks: Lot[] = []
    for (const district of districtCells) {
      const local = roads.filter((road) => inDistrict(road.i, road.j, district))
      const claim = (spec: BuildingSpec, atCentre: boolean) => {
        const candidates = findLots(spec, local, heights, taken, row)
        if (candidates.length === 0) return null
        const reach = (lot: Lot) =>
          Math.hypot(
            lot.x - cellCentre(district.i),
            lot.z - cellCentre(district.j),
          )
        const lot = atCentre
          ? candidates.reduce((best, next) =>
              reach(next) < reach(best) ? next : best,
            )
          : lotStream.pick(candidates)
        for (const cell of lot.cells) taken.add(cell)
        lots.push(lot)
        return lot
      }
      const landmark = claim(BUILDING_SPECS[district.scenario.landmark], true)
      if (landmark) landmarks.push(landmark)
      const wanted = lotStream.int(...biome.buildings)
      for (let index = 0; index < wanted; index++) {
        claim(
          BUILDING_SPECS[lotStream.pick([...district.scenario.buildings])],
          false,
        )
      }
    }

    const pads: Pad[] = lots.map((lot) => {
      const turned = lot.side === 'e' || lot.side === 'w'
      const halfX = (turned ? lot.spec.depth : lot.spec.width) / 2
      const halfZ = (turned ? lot.spec.width : lot.spec.depth) / 2
      return {
        minx: lot.x - halfX,
        maxx: lot.x + halfX,
        minz: lot.z - halfZ,
        maxz: lot.z + halfZ,
        height: lot.height,
      }
    })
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
      ...pads,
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
    const chestSpots: (Point & { inside: boolean })[] = []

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
      const landmark = landmarks.includes(lots[index])
      const roll = openStream.chance(
        landmark ? LANDMARK_OPEN_CHANCE : BUILDING_OPEN_CHANCE,
      )
      const open = lot.spec.interior !== null && roll
      const at = { x: lot.x, y: lot.height, z: lot.z, side: lot.side }
      const condition = conditionStream.pickCondition()
      const id = add(
        lot.spec.id,
        { x: at.x, y: at.y, z: at.z },
        weather(
          createBuildingColliders(lot.spec, at, open),
          condition,
          at.y,
          conditionStream.stream,
        ),
        { open, landmark, side: lot.side, condition },
      )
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
          ...point(lot.spec.width * loot.u, lot.spec.depth * loot.v),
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
      const id = add(
        station.id,
        { x: at.x, y: at.y, z: at.z },
        createBuildingColliders(station, at, true),
        { open: true, landmark: false, side: at.side },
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
          ...point(station.width * loot.u, station.depth * loot.v),
          inside: true,
        })
      }
    }

    if (lake) carveLake(terrain, railZ)
    const railSide = Math.sign(railZ) || 1
    const atSea = (x: number, z: number) =>
      offshore(biome, worldKey, x, z, railSide)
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

    const spawnRoad = roads.reduce((best, road) =>
      Math.hypot(road.x, road.z) < Math.hypot(best.x, best.z) ? road : best,
    )
    const spawn = { x: spawnRoad.x, z: spawnRoad.z }

    const propStream = detail('props')
    const addProp = (kind: string, x: number, z: number) => {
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
          ? { condition: propStream.chance(0.5) ? 'burnt' : 'intact' }
          : {},
      )
    }
    for (let j = 0; j < GRID_SIZE; j++) {
      for (let i = 0; i < GRID_SIZE; i++) {
        const key = cellKey(i, j)
        if (heights.has(key) || taken.has(key)) continue
        if (atSea(cellCentre(i), cellCentre(j)) > -6) continue
        const district = districtCells.find(
          (at) =>
            Math.hypot(i - at.i, j - at.j) <= DISTRICT_RADIUS &&
            inDistrict(i, j, at),
        )
        const forest =
          !district &&
          noise(`${worldKey}:forest`, cellCentre(i), cellCentre(j), 96) <
            biome.wooded
        const chance = district
          ? PROP_CHANCE
          : forest
            ? biome.forest
            : MEADOW_CHANCE
        if (!propStream.chance(chance)) continue
        addProp(
          district
            ? propStream
                .pick([...district.scenario.props])
                .replace('tree', biome.tree)
            : forest
              ? biome.tree
              : 'rock',
          cellCentre(i) + propStream.range(-1, 1),
          cellCentre(j) + propStream.range(-1, 1),
        )
      }
    }
    for (const road of roads) {
      if (road === spawnRoad || Math.abs(road.j - row) <= 1) continue
      if (!propStream.chance(LAMP_CHANCE)) continue
      // A corner of the cell is never on the carriageway of any piece.
      addProp('lamp', road.x + LAMP_OFFSET, road.z + LAMP_OFFSET)
    }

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
      decor: [
        ...trackDecor(row, (x) => railHeight(x, lake)),
        ...galleryDecor(railZ),
        ...palmCrowns(structures),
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
