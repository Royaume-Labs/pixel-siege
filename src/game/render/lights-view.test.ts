import type { PointLight } from 'three'
import { describe, expect, it } from 'vitest'
import { LightsView, type Emitter } from './lights-view.ts'

const lit = (view: LightsView) =>
  view.group.children.filter(
    (light) => (light as unknown as { intensity: number }).intensity > 0,
  ).length

const source = (colliders: Emitter['colliders'] = []): Emitter => ({
  x: 5,
  y: 4,
  z: 0,
  color: 0xffc877,
  intensity: 90,
  range: 28,
  phase: 0.5,
  colliders,
})

describe('LightsView', () => {
  const viewer = { x: 0, y: 0, z: 0 }

  it('switches the sources on at dusk and off at dawn, one by one', () => {
    const view = new LightsView([
      { ...source(), phase: 0 },
      { ...source(), phase: 0.9 },
    ])
    const at = (hour: number) => {
      view.update(hour, viewer, null, 1)
      return lit(view)
    }
    expect([at(12), at(18), at(23), at(6), at(8)]).toEqual([0, 1, 2, 1, 0])
  })

  it('goes dark when its source is destroyed', () => {
    const collider = { alive: true } as Emitter['colliders'][number]
    const view = new LightsView([source([collider])])
    view.update(23, viewer, null, 0.1)
    collider.alive = false
    view.update(23, viewer, null, 0.1)
    expect(lit(view)).toBe(0)
  })

  const owned = () =>
    source([{ alive: true, structureId: 'a' } as Emitter['colliders'][number]])

  it('turns the light of a broken structure off', () => {
    const view = new LightsView([owned()])
    view.update(23, viewer, null, 0.1)
    view.remove('a')
    view.update(23, viewer, null, 0.1)
    expect(lit(view)).toBe(0)
  })

  it('goes dark when the glass at the source breaks, not farther', () => {
    const view = new LightsView([source()])
    view.shatter([9, 3, -1, 10, 5, 1])
    view.update(23, viewer, null, 0.1)
    expect(lit(view)).toBe(1)
    view.shatter([4.8, 3.8, -0.2, 5.2, 4.2, 0.2])
    view.update(23, viewer, null, 0.1)
    expect(lit(view)).toBe(0)
  })

  it('makes a damaged lamp flicker', () => {
    const view = new LightsView([owned()])
    view.flicker('a')
    const levels = new Set<number>()
    for (let frame = 0; frame < 30; frame++) {
      view.update(23, viewer, null, 0.05)
      levels.add((view.group.children[0] as PointLight).intensity)
    }
    expect(levels.size).toBe(2)
  })

  it('lets a fire burn by day, its light never steady', () => {
    const view = new LightsView([{ ...source(), flame: true }])
    const levels = new Set<number>()
    for (let frame = 0; frame < 30; frame++) {
      view.update(12, viewer, null, 0.05)
      levels.add((view.group.children[0] as PointLight).intensity)
    }
    expect(levels.size).toBeGreaterThan(10)
    expect(Math.min(...levels)).toBeGreaterThan(0)
  })

  it('sweeps the light of a moving spot', () => {
    const view = new LightsView([{ ...source(), sweep: [0, 2] }])
    const depths = new Set<number>()
    for (let frame = 0; frame < 30; frame++) {
      view.update(23, viewer, null, 0.1)
      depths.add(view.group.children[0].position.z)
    }
    expect(depths.size).toBeGreaterThan(10)
  })

  it('flashes while the trigger is held and goes dark after', () => {
    const view = new LightsView([])
    view.update(12, viewer, viewer, 0.01)
    expect(lit(view)).toBe(1)
    view.update(12, viewer, null, 0.1)
    expect(lit(view)).toBe(0)
  })
})
