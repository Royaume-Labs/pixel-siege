import { describe, expect, it } from 'vitest'
import type { Collider } from '../world/collision/collider.ts'
import { ScenarioGenerator } from '../world/scenario/scenario-generator.ts'
import { CAR_FLOOR } from '../world/scenario/rail.ts'
import {
  DWELL_SECONDS,
  trainState,
  tripSeconds,
} from '../world/scenario/train.ts'
import type { WorldLayout } from '../world/scenario/types.ts'
import { World } from '../world/world.ts'
import type { WorldGeneratorLike } from '../world/world.ts'
import { TrainSystem, trainOf } from './train-system.ts'

interface TestWorld {
  layout: WorldLayout
  getStructure(id: string): { colliders: readonly Collider[] }
  collideCircle(
    position: { x: number; z: number },
    radius: number,
    feetY: number,
    bodyHeight: number,
    resolve: boolean,
  ): { hit: boolean; support: number | null }
}

const createRide = (seed: string) => {
  const world = new World({
    // Its theme is a partial `ThemeDefinition`, which the world only carries.
    generator: new ScenarioGenerator() as unknown as WorldGeneratorLike,
  }).regenerate(seed) as TestWorld
  const { train } = world.layout
  const floor = train.height + CAR_FLOOR
  const platform = train.side * 2.5
  const wagon = train.from + train.cars[1].offset
  const player = {
    position: { x: wagon, y: floor, z: train.z + platform },
  }
  const system = new TrainSystem({ ...trainOf(world)!, player })
  /** Walk toward `z` while the run clock goes from `from` to `to`. */
  const run = (from: number, to: number, z = player.position.z) => {
    for (let time = from; time < to; time += 0.05) {
      system.update(time)
      const dz = z - player.position.z
      player.position.z += Math.sign(dz) * Math.min(Math.abs(dz), 0.2)
      const { support } = world.collideCircle(
        player.position,
        0.4,
        player.position.y,
        1.78,
        true,
      )
      expect(support).toBeCloseTo(player.position.y, 4)
    }
  }
  return { world, train, player, run }
}

describe('trainState', () => {
  it('shuttles between both ends and dwells there', () => {
    const trip = DWELL_SECONDS + tripSeconds(184)
    expect(trainState(0, -92, 92)).toEqual({ x: -92, stopped: true })
    expect(trainState(trip, -92, 92)).toEqual({ x: 92, stopped: true })
    expect(trainState(trip * 2, -92, 92)).toEqual({ x: -92, stopped: true })
    let previous = -92
    for (let t = DWELL_SECONDS; t < trip; t += 0.1) {
      const { x } = trainState(t, -92, 92)
      expect(x - previous).toBeGreaterThanOrEqual(0)
      expect(x - previous).toBeLessThanOrEqual(2.01)
      previous = x
    }
    expect(previous).toBeCloseTo(92, 0)
  })
})

describe('TrainSystem', { timeout: 60_000 }, () => {
  it('lets the player board, hide and ride to the other station', () => {
    for (const seed of [
      'SEED1',
      'SEED2',
      'SEED3',
      'SEED4',
      'SEED9',
      'ROYAUME',
    ]) {
      const { train, player, run } = createRide(seed)
      run(0, 2, train.z)
      expect(player.position.z, seed).toBeCloseTo(train.z, 4)
      const trip = DWELL_SECONDS + tripSeconds(train.to - train.from)
      run(2, trip + 1)
      expect(player.position.x, seed).toBeCloseTo(
        train.to + train.cars[1].offset,
        1,
      )
    }
  })

  it('keeps a rider inside while it moves', () => {
    const { train, player, run } = createRide('SEED1')
    run(0, 2, train.z)
    run(2, DWELL_SECONDS + 0.5)
    // Doors are closed now: walking toward the platform stops at them.
    run(DWELL_SECONDS + 0.5, DWELL_SECONDS + 3, train.z + train.side * 3)
    expect(Math.abs(player.position.z - train.z)).toBeLessThan(1.5)
  })
})
