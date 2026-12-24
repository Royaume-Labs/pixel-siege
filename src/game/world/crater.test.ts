import { describe, expect, it } from 'vitest'
import { ScenarioGenerator } from './scenario/scenario-generator.ts'
import { MAX_CRATER_DEPTH } from './scenario/terrain.ts'
import { World } from './world.ts'

const world = new World({ generator: new ScenarioGenerator() })
world.regenerate('CRATERS')

/** A free spot: the first one where the ground gives way. */
function dig() {
  for (let x = -450; x < 450; x += 23) {
    for (let z = -450; z < 450; z += 23) {
      const before = world.heightAt(x, z)
      if (world.crater(x, z, 6, 0.7)) return { x, z, before }
    }
  }
  throw new Error('No open ground')
}

describe('craters', () => {
  it('digs a bowl the player can walk out of, down to a floor', () => {
    const { x, z, before } = dig()
    for (let i = 0; i < 5; i++) world.crater(x, z, 6, 0.7)
    const bottom = world.heightAt(x, z)

    expect(bottom).toBeLessThan(before)
    for (let d = 0; d < 8; d += 0.25) {
      const step = Math.abs(
        world.heightAt(x + d + 0.25, z) - world.heightAt(x + d, z),
      )
      expect(step).toBeLessThanOrEqual(0.25)
      expect(before - world.heightAt(x + d, z)).toBeLessThanOrEqual(
        MAX_CRATER_DEPTH + 2,
      )
    }
  })

  it('leaves roads alone', () => {
    const road = world.layout!.roads[0]
    const before = world.heightAt(road.x, road.z)
    world.crater(road.x, road.z, 6, 0.7)
    expect(world.heightAt(road.x, road.z)).toBe(before)
  })

  it('is filled again for the next run on the same map', () => {
    const { x, z, before } = dig()
    world.layout!.terrain.restore()
    expect(world.heightAt(x, z)).toBeGreaterThanOrEqual(before)
  })

  it('tells the roads from the open ground', () => {
    const { x, z } = dig()
    const road = world.layout!.roads[0]
    expect(world.surfaceAt(x, z)).not.toBeNull()
    expect(world.surfaceAt(road.x, road.z)).not.toBeNull()
  })
})
