import { describe, expect, it } from 'vitest'
import { PLAYER_CONSTANTS } from '../../core/constants.ts'
import { World } from '../world.ts'
import { SeededRandom, hashSeed } from '../../core/rng.ts'
import { BIOMES, SEA_BED } from './biomes.ts'
import { outline } from './boundary.ts'
import { GROUND_BASE, HALF_EXTENT } from './bounds.ts'
import { DIP, WATER_LEVEL, railHeight } from './lake.ts'
import { DOOR_WIDTH } from './buildings.ts'
import { SCENARIOS } from './catalog.ts'
import { ScenarioGenerator } from './scenario-generator.ts'
import { ROAD_LINKS, STEPS, cellKey } from './roads.ts'
import { MAX_RELIEF, VERTEX_COUNT } from './terrain.ts'
import type { Side, WorldLayout } from './types.ts'

const generator = new ScenarioGenerator()
/** `World` is still JavaScript: type the parts of it the tests read. */
interface TestWorld {
  layout: WorldLayout
  halfExtent: number
  spawnManager: { isInsideBounds(x: number, z: number): boolean }
  spawn: { x: number; z: number }
  colliders: readonly {
    kind: string
    structureId: string | null
    alive: boolean
  }[]
  heightAt(x: number, z: number): number
  collideCircle(
    position: { x: number; z: number },
    radius: number,
    feetY: number,
    bodyHeight: number,
  ): { hit: boolean; support: number | null }
}
const createWorld = (seed: string) =>
  new World({ generator: generator as never }).regenerate(
    seed,
  ) as unknown as TestWorld
const SEEDS = Array.from({ length: 8 }, (_, index) => `SEED${index}`)
const worlds = SEEDS.map((seed) => generator.generate(seed))

const snapshot = (world: (typeof worlds)[number]) =>
  JSON.stringify([
    world.layout.scenario.id,
    world.layout.roads,
    world.structures.map((s) => [s.id, s.colliders.map((c) => c.minx)]),
    Array.from(world.layout.terrain.heights),
  ])

// A 1 km world takes about a second to build.
describe('ScenarioGenerator', { timeout: 60_000 }, () => {
  it('rebuilds the same world from the same seed', () => {
    expect(snapshot(generator.generate('seed1'))).toBe(snapshot(worlds[1]))
  })

  it('differs by seed and reaches every scenario', () => {
    expect(new Set(worlds.map(snapshot)).size).toBe(SEEDS.length)
    for (const { layout } of worlds) {
      expect(layout.districts).toHaveLength(24)
      expect(new Set(layout.districts.map((d) => d.scenario.id)).size).toBe(
        SCENARIOS.length,
      )
    }
  })

  it('gives every district its landmark, the hospital open or sealed', () => {
    const open = new Set<unknown>()
    for (const world of worlds) {
      const landmarks = world.structures.filter((s) => s.metadata.landmark)
      expect(landmarks.map((s) => s.definitionId).sort()).toEqual(
        world.layout.districts.map((d) => d.scenario.landmark).sort(),
      )
      for (const landmark of landmarks) {
        if (landmark.definitionId === 'hospital') {
          open.add(landmark.metadata.open)
        }
      }
    }
    expect(open).toEqual(new Set([true, false]))
  })

  it('takes the world from the first half of the seed only', () => {
    const [a, b, c] = ['ALPHA-ONE', 'ALPHA-TWO', 'BRAVO-ONE'].map((seed) =>
      generator.generate(seed),
    )
    expect(a.layout.biome.id).toBe(b.layout.biome.id)
    expect(a.layout.roads).toEqual(b.layout.roads)
    expect(a.layout.rail).toEqual(b.layout.rail)
    expect(snapshot(a)).not.toBe(snapshot(b))
    expect(c.layout.roads).not.toEqual(a.layout.roads)
  })

  it('draws every kind of world and every building condition', () => {
    const biomes = new Set(
      Array.from(
        { length: 60 },
        (_, index) =>
          BIOMES[
            new SeededRandom(hashSeed(`W${index}:biome`)).int(
              0,
              BIOMES.length - 1,
            )
          ].id,
      ),
    )
    expect(biomes.size).toBe(BIOMES.length)
    const conditions = new Set(
      worlds[0].structures
        .filter((s) => s.category === 'building')
        .map((s) => s.metadata.condition)
        .filter(Boolean),
    )
    expect(conditions).toEqual(new Set(['intact', 'burnt', 'ruined']))
  })

  it('builds towns, not scattered houses', () => {
    for (const world of worlds) {
      const buildings = world.structures.filter(
        (s) => s.category === 'building',
      )
      expect(buildings.length).toBeGreaterThan(300)
    }
  })

  it('stops the player at the dome', () => {
    const world = createWorld('SEED0')
    for (const angle of [0, 0.8, Math.PI / 2, 3.9]) {
      const { x, z } = outline(angle)
      expect(world.collideCircle({ x, z }, 0.4, 8, 1.78).hit).toBe(true)
    }
  })

  it('connects every road piece to the same network', () => {
    for (const { layout } of worlds) {
      const pieces = new Map(layout.roads.map((r) => [cellKey(r.i, r.j), r]))
      const seen = new Set<number>()
      const queue = [layout.roads[0]]
      while (queue.length > 0) {
        const road = queue.pop()!
        const key = cellKey(road.i, road.j)
        if (seen.has(key)) continue
        seen.add(key)
        for (const side of Object.keys(STEPS) as Side[]) {
          if (!(road.links & ROAD_LINKS[side])) continue
          const [di, dj] = STEPS[side]
          const next = pieces.get(cellKey(road.i + di, road.j + dj))!
          const back = { n: 's', s: 'n', e: 'w', w: 'e' }[side] as Side
          expect(next.links & ROAD_LINKS[back]).not.toBe(0)
          queue.push(next)
        }
      }
      expect(seen.size).toBe(layout.roads.length)
    }
  })

  it('keeps the relief bounded, walkable on roads and flat under buildings', () => {
    for (const world of worlds) {
      const { terrain, roads } = world.layout
      // One assertion per world: 3 214 849 vertices each.
      expect(
        terrain.heights.reduce((a, b) => Math.min(a, b)),
      ).toBeGreaterThanOrEqual(Math.min(SEA_BED, GROUND_BASE - DIP))
      expect(
        terrain.heights.reduce((a, b) => Math.max(a, b)),
      ).toBeLessThanOrEqual(GROUND_BASE + MAX_RELIEF)
      for (const road of roads) {
        for (let d = -4; d < 4; d += 1) {
          const step = Math.abs(
            terrain.heightAt(road.x + d + 1, road.z) -
              terrain.heightAt(road.x + d, road.z),
          )
          expect(step).toBeLessThan(0.45)
        }
      }
      for (const structure of world.structures) {
        if (structure.category !== 'building') continue
        for (const c of structure.colliders) {
          if (c.kind === 'roof' || c.miny > structure.colliders[0].miny)
            continue
          for (const [x, z] of [
            [c.minx, c.minz],
            [c.maxx, c.maxz],
          ]) {
            // Door boards stand just in front of the pad, still on flat ground.
            expect(terrain.heightAt(x, z)).toBeCloseTo(c.miny, 1)
          }
        }
      }
    }
    expect(VERTEX_COUNT).toBe(1793)
  })

  it('never overlaps two buildings or covers a road', () => {
    for (const world of worlds) {
      const boxes = world.structures
        .filter((s) => s.category === 'building')
        .map((s) => ({
          minx: Math.min(...s.colliders.map((c) => c.minx)),
          maxx: Math.max(...s.colliders.map((c) => c.maxx)),
          minz: Math.min(...s.colliders.map((c) => c.minz)),
          maxz: Math.max(...s.colliders.map((c) => c.maxz)),
        }))
      // One assertion per world: tens of thousands of pairs each.
      const clashes = boxes.filter(
        (a, index) =>
          Math.abs(a.minx) >= HALF_EXTENT ||
          boxes
            .slice(index + 1)
            .some(
              (b) =>
                a.maxx >= b.minx &&
                b.maxx >= a.minx &&
                a.maxz >= b.minz &&
                b.maxz >= a.minz,
            ) ||
          world.layout.roads.some(
            (road) =>
              a.maxx > road.x - 4 + 1e-6 &&
              a.minx < road.x + 4 - 1e-6 &&
              a.maxz > road.z - 4 + 1e-6 &&
              a.minz < road.z + 4 - 1e-6,
          ),
      )
      expect(clashes).toEqual([])
    }
  })

  it('shuts some doorways, the same ones for the same seed', () => {
    const leaves = (world: ReturnType<typeof createWorld>) =>
      world.colliders.filter((c) => c.kind === 'door')
    const world = createWorld(SEEDS[0])
    const shut = leaves(world).length
    expect(shut).toBeGreaterThan(0)
    expect(shut).toBeLessThan(world.layout.doors.length)
    expect(leaves(createWorld(SEEDS[0]))).toEqual(leaves(world))
  })

  it('lets the player walk through the door of every open building', () => {
    const radius = PLAYER_CONSTANTS.RADIUS
    expect(DOOR_WIDTH).toBeGreaterThan(radius * 2)
    let doors = 0
    for (const seed of SEEDS) {
      const world = createWorld(seed)
      const shut = new Set(
        world.colliders
          .filter((c) => c.kind === 'door')
          .map((c) => c.structureId),
      )
      for (const { structureId, outside, inside } of world.layout.doors) {
        for (let t = 0; t <= 1; t += 0.05) {
          const position = {
            x: outside.x + (inside.x - outside.x) * t,
            z: outside.z + (inside.z - outside.z) * t,
          }
          const feet = world.heightAt(position.x, position.z)
          const { hit } = world.collideCircle(position, radius, feet, 1.78)
          // A shut leaf is the only thing allowed in a doorway.
          if (!shut.has(structureId))
            expect(hit, `${seed} door at ${position.x},${position.z}`).toBe(
              false,
            )
        }
        doors += 1
      }
    }
    expect(doors).toBeGreaterThan(50)
  })

  it('uses the whole 1 km map', () => {
    for (const seed of SEEDS.slice(0, 5)) {
      const world = createWorld(seed)
      expect(world.halfExtent).toBe(HALF_EXTENT)
      expect(world.spawnManager.isInsideBounds(450, -450)).toBe(true)
      expect(world.spawnManager.isInsideBounds(HALF_EXTENT - 1, 0)).toBe(false)
    }
  })

  it('lays a level line with two reachable stations and a level crossing', () => {
    const rows = new Set<number>()
    for (const [index, world] of worlds.entries()) {
      const { rail, roads, paths, terrain } = world.layout
      rows.add(rail.z)
      for (let x = -HALF_EXTENT; x <= HALF_EXTENT; x += 2) {
        for (const offset of [-3, 0, 3]) {
          expect(terrain.heightAt(x, rail.z + offset)).toBeCloseTo(
            railHeight(x, world.layout.water !== null),
            4,
          )
        }
      }
      const onLine = roads.filter((road) => road.z === rail.z)
      expect(onLine.length, SEEDS[index]).toBeGreaterThan(0)
      for (const road of onLine) expect(road.shape).toBe('straight')
      expect(rail.stations).toHaveLength(2)
      for (const path of paths) {
        const end = path[path.length - 1]
        expect(
          roads.some((road) => road.x === end.x && road.z === end.z),
          SEEDS[index],
        ).toBe(true)
      }
    }
    expect(rows.size).toBeGreaterThan(1)
  })

  it('digs a lake on some seeds and keeps the tube under water', () => {
    const wet = worlds.filter((world) => world.layout.water !== null)
    expect(wet.length).toBeGreaterThan(worlds.length / 4)
    expect(wet.length).toBeLessThan((worlds.length * 3) / 4)
    for (const world of wet) {
      const { water, rail, roads, terrain } = world.layout
      expect(railHeight(-1024, true) + 4.1).toBeLessThan(WATER_LEVEL)
      expect(terrain.heightAt(-1024, rail.z)).toBeCloseTo(rail.height - DIP, 4)
      // Ground at the edge of the water is above its surface: it cannot spill.
      for (let x = water!.minx; x <= water!.maxx; x += 2) {
        for (const z of [water!.minz, water!.maxz]) {
          expect(terrain.heightAt(x, z)).toBeGreaterThan(water!.level)
        }
      }
      for (const road of roads) {
        const wetRoad =
          road.x > water!.minx &&
          road.x < water!.maxx &&
          road.z > water!.minz &&
          road.z < water!.maxz
        expect(wetRoad).toBe(false)
      }
    }
  })

  it('has platform stairs the player can walk up', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      const world = createWorld(seed)
      const { rail } = world.layout
      const [west] = rail.stations
      const side = rail.z < 0 ? 1 : -1
      const z = west.z + side * 3
      let feet = rail.height
      for (let x = west.x + 15; x > west.x + 8; x -= 0.1) {
        const { hit, support } = world.collideCircle({ x, z }, 0.4, feet, 1.78)
        expect(hit, `${seed} stairs at ${x}`).toBe(false)
        feet = Math.max(feet, support!)
      }
      expect(feet).toBeCloseTo(rail.height + 1, 4)
    }
  })

  it('puts the player on free road ground', () => {
    for (const seed of SEEDS) {
      const world = createWorld(seed)
      const { x, z } = world.spawn
      const feet = world.heightAt(x, z)
      const result = world.collideCircle({ x, z }, 0.4, feet, 1.78)
      expect(result.hit).toBe(false)
      expect(result.support).toBeCloseTo(feet, 5)
    }
  })
})
