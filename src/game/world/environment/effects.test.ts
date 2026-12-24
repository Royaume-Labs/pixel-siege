import { describe, expect, it } from 'vitest'
import { MATERIALS } from '../../data/materials.ts'
import { EFFECT_TUNING, VOLUMES } from '../../data/volumes.ts'
import { fillPuddles, FireField, lavaAt, spotsAround } from './effects.ts'

const wind = { x: 1, z: 0 }
const anywhere = () => true

describe('volumes', () => {
  it('use a state their material has', () => {
    for (const { material, state } of Object.values(VOLUMES)) {
      expect(Object.keys(MATERIALS[material].states)).toContain(state)
    }
  })
})

describe('spotsAround', () => {
  it('gives the same spots for a seed', () => {
    const spots = spotsAround('A', 'puddle', 10, 10)
    expect(spots.length).toBeGreaterThan(0)
    expect(spotsAround('A', 'puddle', 10, 10)).toEqual(spots)
    expect(spotsAround('B', 'puddle', 10, 10)).not.toEqual(spots)
  })
})

describe('puddles and lava', () => {
  it('pool under the rain and dry after', () => {
    const full = fillPuddles(0, 1, 1000)
    expect(full).toBe(1)
    expect(fillPuddles(full, 0, 10)).toBeLessThan(1)
    expect(fillPuddles(full, 0, 1000)).toBe(0)
  })

  it('flows then cools', () => {
    const { flowSeconds } = EFFECT_TUNING.lava
    expect(lavaAt(0, 0).id).toBe('lava-flow')
    expect(lavaAt(flowSeconds + 1, 0).id).toBe('lava-crust')
  })
})

describe('FireField', () => {
  const burn = (field: FireField, seconds: number, wet = 0) => {
    for (let t = 0; t < seconds; t++) field.step(1, wind, wet, anywhere)
  }

  it('spreads downwind, then burns out', () => {
    const field = new FireField()
    field.light(0, 0)
    burn(field, 10)
    expect(field.fires.length).toBeGreaterThan(1)
    expect(Math.max(...field.fires.map((fire) => fire.x))).toBeGreaterThan(0)
    burn(field, 60)
    expect(field.fires).toHaveLength(0)
  })

  it('goes out fast and spreads no further in the rain', () => {
    const field = new FireField()
    field.light(0, 0)
    burn(field, 3, 1)
    expect(field.fires).toHaveLength(1)
    burn(field, 2, 1)
    expect(field.fires).toHaveLength(0)
  })
})
