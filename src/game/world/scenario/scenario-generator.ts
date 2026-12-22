import { SeededRandom, hashSeed } from '../../core/rng.js'
import { Collider } from '../collision/collider.js'
import { createEnemySpawnCandidates } from '../spawn-manager.js'
import { StructureRegistry } from '../structures/structure-registry.js'
import {
  DEFAULT_SEED,
  MAX_SEED_LENGTH,
  STRUCTURE_CATEGORIES,
  WORLD_BORDER,
} from '../world-constants.js'
import { resolveThemeId, themeForSeed } from '../world-generator.js'
import { GROUND_BASE, HALF_EXTENT } from './bounds.ts'
import { createBuildingColliders, localFrame } from './buildings.ts'
import { BUILDING_SPECS, PROP_SIZES, SCENARIOS } from './catalog.ts'
import {
  CELL_SIZE,
  GRID_SIZE,
  STEPS,
  cellCentre,
  cellKey,
  createRoads,
} from './roads.ts'
import { MAX_RELIEF, type Pad, createTerrain, roadHeights } from './terrain.ts'
import type {
  BuildingSpec,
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
const PROP_CHANCE = 0.45
const LAMP_CHANCE = 0.2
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

/** Every way to fit `spec` with its front on a road, on still free cells. */
function findLots(
  spec: BuildingSpec,
  roads: readonly RoadPiece[],
  heights: ReadonlyMap<number, number>,
  taken: ReadonlySet<number>,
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
        if (height === undefined) fits = false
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
  for (const [id, [width, height, depth]] of Object.entries(PROP_SIZES)) {
    registry.register({
      id,
      category: STRUCTURE_CATEGORIES.PROP,
      dimensions: { width, height, depth },
    })
  }
  return registry
}

function borderColliders(): Collider[] {
  const edge = HALF_EXTENT + WORLD_BORDER.offset
  const { thickness } = WORLD_BORDER
  const length = HALF_EXTENT * 2 + 2.4
  const height = GROUND_BASE + MAX_RELIEF + WORLD_BORDER.height
  return [
    [-edge, 0, thickness, length],
    [edge, 0, thickness, length],
    [0, -edge, length, thickness],
    [0, edge, length, thickness],
  ].map(([x, z, width, depth]) =>
    Collider.fromBox({ x, z, width, height, depth, kind: 'border' }),
  )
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
    const stream = (stage: string) =>
      new SeededRandom(hashSeed(`${seedStr}:${stage}`))

    const scenario: ScenarioSpec = stream('scenario').pick([...SCENARIOS])
    const roads = createRoads(stream('roads'))
    const heights = roadHeights(seedStr, roads)

    const lotStream = stream('lots')
    const taken = new Set<number>()
    const lots: Lot[] = []
    const claim = (spec: BuildingSpec, nearCentre: boolean) => {
      const candidates = findLots(spec, roads, heights, taken)
      if (candidates.length === 0) return
      const reach = (lot: Lot) => Math.hypot(lot.x, lot.z)
      const lot = nearCentre
        ? candidates.reduce((best, next) =>
            reach(next) < reach(best) ? next : best,
          )
        : lotStream.pick(candidates)
      for (const cell of lot.cells) taken.add(cell)
      lots.push(lot)
    }
    claim(BUILDING_SPECS[scenario.landmark], true)
    const wanted = lotStream.int(18, 28)
    for (let index = 0; index < wanted; index++) {
      claim(BUILDING_SPECS[lotStream.pick([...scenario.buildings])], false)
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
    const terrain = createTerrain(seedStr, roads, heights, pads)

    const structures: GeneratedStructure[] = []
    const colliders: Collider[] = borderColliders()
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

    const openStream = stream('doors')
    lots.forEach((lot, index) => {
      const landmark = index === 0 && lot.spec.id === scenario.landmark
      const roll = openStream.chance(
        landmark ? LANDMARK_OPEN_CHANCE : BUILDING_OPEN_CHANCE,
      )
      const open = lot.spec.interior !== null && roll
      const at = { x: lot.x, y: lot.height, z: lot.z, side: lot.side }
      const id = add(
        lot.spec.id,
        { x: at.x, y: at.y, z: at.z },
        createBuildingColliders(lot.spec, at, open),
        { open, landmark, side: lot.side },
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

    const spawnRoad = roads.reduce((best, road) =>
      Math.hypot(road.x, road.z) < Math.hypot(best.x, best.z) ? road : best,
    )
    const spawn = { x: spawnRoad.x, z: spawnRoad.z }

    const propStream = stream('props')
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
        {},
      )
    }
    for (let j = 0; j < GRID_SIZE; j++) {
      for (let i = 0; i < GRID_SIZE; i++) {
        const key = cellKey(i, j)
        if (heights.has(key) || taken.has(key)) continue
        if (!propStream.chance(PROP_CHANCE)) continue
        addProp(
          propStream.pick([...scenario.props]),
          cellCentre(i) + propStream.range(-1, 1),
          cellCentre(j) + propStream.range(-1, 1),
        )
      }
    }
    for (const road of roads) {
      if (road === spawnRoad || !propStream.chance(LAMP_CHANCE)) continue
      // A corner of the cell is never on the carriageway of any piece.
      addProp('lamp', road.x + LAMP_OFFSET, road.z + LAMP_OFFSET)
    }

    const layout: WorldLayout = {
      halfExtent: HALF_EXTENT,
      groundBase: GROUND_BASE,
      scenario,
      terrain,
      roads,
      doors,
    }
    const landmark = lots[0]
    return {
      seedStr,
      seed,
      theme,
      structures,
      colliders,
      spawn,
      chestSpots,
      enemySpawnCandidates: createEnemySpawnCandidates({
        seedStr,
        colliders,
        origin: spawn,
      }),
      keyLocations: landmark
        ? [{ id: 'landmark', x: landmark.x, z: landmark.z }]
        : [],
      layout,
    }
  }
}
