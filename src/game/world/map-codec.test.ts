import { describe, expect, it } from 'vitest'
import { decodeMap, encodeMap } from './map-codec.ts'
import { ScenarioGenerator } from './scenario/scenario-generator.ts'
import { World } from './world.ts'

describe('map codec', { timeout: 60_000 }, () => {
  it('rebuilds the generated map on the other side', () => {
    const generator = new ScenarioGenerator()
    const source = generator.generate('TEST')
    const bytes = encodeMap(source)
    const map = decodeMap(bytes.buffer as ArrayBuffer)

    expect(map.spawn).toEqual(source.spawn)
    expect(map.theme).toEqual(source.theme)
    expect(map.structures).toHaveLength(source.structures.length)
    expect(map.colliders).toHaveLength(source.colliders.length)
    const last = source.structures.at(-1)!
    expect(map.structures.at(-1)!.colliders[0].minx).toBeCloseTo(
      last.colliders[0].minx,
      3,
    )
    for (const [x, z] of [
      [0, 0],
      [321.5, -877.25],
      [-1500, 1500],
    ]) {
      expect(map.layout!.terrain.heightAt(x, z)).toBeCloseTo(
        source.layout!.terrain.heightAt(x, z),
        2,
      )
    }
    const world = new World({ generator: { generate: () => map } })
    expect(world.regenerate('TEST').isGenerated).toBe(true)
  })
})
