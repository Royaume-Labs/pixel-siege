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
  colliders,
})

describe('LightsView', () => {
  const viewer = { x: 0, y: 0, z: 0 }

  it('lights the sources at night only', () => {
    const view = new LightsView([source()])
    view.update(0, viewer, null, 0.1)
    expect(lit(view)).toBe(0)
    view.update(1, viewer, null, 0.1)
    expect(lit(view)).toBe(1)
  })

  it('goes dark when its source is destroyed', () => {
    const collider = { alive: true } as Emitter['colliders'][number]
    const view = new LightsView([source([collider])])
    view.update(1, viewer, null, 0.1)
    collider.alive = false
    view.update(1, viewer, null, 0.1)
    expect(lit(view)).toBe(0)
  })

  it('flashes while the trigger is held and goes dark after', () => {
    const view = new LightsView([])
    view.update(0, viewer, viewer, 0.01)
    expect(lit(view)).toBe(1)
    view.update(0, viewer, null, 0.1)
    expect(lit(view)).toBe(0)
  })
})
