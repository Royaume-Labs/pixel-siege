// @ts-expect-error: the project has no Node type definitions.
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import bounds from '../data/model-bounds.json'
import { BIOMES } from '../world/scenario/biomes.ts'
import { BUILDING_SPECS } from '../world/scenario/catalog.ts'
import { ScenarioGenerator } from '../world/scenario/scenario-generator.ts'
import { World } from '../world/world.js'
import {
  BUILDING_MODELS,
  GLOW_CODE,
  glowCode,
  planModels,
} from './environment-models.ts'

describe('planModels', { timeout: 60_000 }, () => {
  const world = new World({ generator: new ScenarioGenerator() })
  world.regenerate('MODELS-SEED')

  it('only names models that exist, and picks the same ones every time', () => {
    const models = new Set(
      BIOMES.flatMap((biome) =>
        planModels(world.structures, biome.id).map((item) => item.model),
      ),
    )
    const missing = [...models].filter(
      (id) => !existsSync(`public/assets/models/environment/${id}.glb`),
    )
    expect(missing).toEqual([])
    expect(planModels(world.structures, 'city')).toEqual(
      planModels(world.structures, 'city'),
    )
  })

  it('leaves the walls of enterable buildings as they are', () => {
    const covered = new Set(
      planModels(world.structures, 'city').flatMap((item) => item.colliders),
    )
    const walls = world.structures
      .filter((structure) => structure.metadata.open)
      .flatMap((structure) => structure.colliders)
      .filter((collider) => collider.kind === 'wall')
    expect(walls.some((collider) => covered.has(collider))).toBe(false)
  })
})

describe('glowCode', () => {
  it('tells the two sides of a vehicle apart, and flames from lamps', () => {
    expect(glowCode('vehicle', -0.6)).toBe(GLOW_CODE.left)
    expect(glowCode('vehicle', 0.6)).toBe(GLOW_CODE.right)
    expect(glowCode('vehicle', 0)).toBe(GLOW_CODE.parked)
    expect(glowCode('fire', 0.6)).toBe(GLOW_CODE.flame)
    expect(glowCode('street', 0.6)).toBe(GLOW_CODE.lamp)
  })

  it('chases the bulbs of a frame and swings each spot on its own', () => {
    expect(glowCode('lamp', 0.6, 'bulbs')).toBe(GLOW_CODE.chase)
    const spots = [-2.3, -1.4, -0.5, 0.5, 1.4, 2.3].map((x) =>
      glowCode('neon', x, 'spots'),
    )
    expect(new Set(spots).size).toBe(6)
    for (const code of spots) expect(code).toBeLessThan(0.5)
    for (const code of spots) expect(code).toBeGreaterThan(0.05)
  })
})

describe('building models', () => {
  it('are not squashed or stretched out of shape', () => {
    for (const spec of Object.values(BUILDING_SPECS)) {
      for (const model of BUILDING_MODELS[spec.id] ?? []) {
        const [x0, y0, z0, x1, y1, z1] = (
          bounds as Record<string, { box: number[] }>
        )[model].box
        const ratios = [
          spec.width / (x1 - x0),
          spec.height / (y1 - y0),
          spec.depth / (z1 - z0),
        ]
        const spread = Math.max(...ratios) / Math.min(...ratios)
        expect(spread, `${spec.id} as ${model}`).toBeLessThan(1.3)
      }
    }
  })
})
