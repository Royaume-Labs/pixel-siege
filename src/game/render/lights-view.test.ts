import type { PointLight } from 'three'
import { describe, expect, it } from 'vitest'
import { LightsView } from './lights-view.ts'

const lit = (view: LightsView) =>
  view.group.children.filter(
    (light) => (light as unknown as { intensity: number }).intensity > 0,
  ).length

describe('LightsView', () => {
  const viewer = { x: 0, y: 0, z: 0 }

  it('lights the lamps at night only', () => {
    const view = new LightsView([{ x: 5, y: 4, z: 0 }])
    view.update(0, viewer, null, 0.1)
    expect(lit(view)).toBe(0)
    view.update(1, viewer, null, 0.1)
    expect(lit(view)).toBe(1)
  })

  it('turns a broken lamp off', () => {
    const view = new LightsView([{ id: 'a', x: 5, y: 4, z: 0 }])
    view.update(1, viewer, null, 0.1)
    view.remove('a')
    view.update(1, viewer, null, 0.1)
    expect(lit(view)).toBe(0)
  })

  it('makes a damaged lamp flicker', () => {
    const view = new LightsView([{ id: 'a', x: 5, y: 4, z: 0 }])
    view.flicker('a')
    const levels = new Set<number>()
    for (let frame = 0; frame < 30; frame++) {
      view.update(1, viewer, null, 0.05)
      levels.add((view.group.children[0] as PointLight).intensity)
    }
    expect(levels.size).toBe(2)
  })

  it('flashes while the trigger is held and goes dark after', () => {
    const view = new LightsView([])
    view.update(0, viewer, viewer, 0.01)
    expect(lit(view)).toBe(1)
    view.update(0, viewer, null, 0.1)
    expect(lit(view)).toBe(0)
  })
})
