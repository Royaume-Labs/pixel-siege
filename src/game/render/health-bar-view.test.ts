import { describe, expect, it } from 'vitest'
import { HealthBarPaints, HealthBarView } from './health-bar-view.ts'

describe('HealthBarView', () => {
  it('stays hidden until the first wound, and once dead', () => {
    const bar = new HealthBarView(new HealthBarPaints())
    bar.update(0.05, 100, 100)
    expect(bar.group.visible).toBe(false)
    bar.update(0.05, 70, 100)
    expect(bar.group.visible).toBe(true)
    bar.update(0.05, 0, 100)
    expect(bar.group.visible).toBe(false)
  })

  it('drains the trail after the fill has dropped', () => {
    const bar = new HealthBarView(new HealthBarPaints())
    bar.update(0.05, 40, 100)
    expect(bar.shares).toEqual({ fill: 0.4, trail: 1 })
    for (let i = 0; i < 40; i++) bar.update(0.05, 40, 100)
    expect(bar.shares).toEqual({ fill: 0.4, trail: 0.4 })
  })

  it('turns from green to red', () => {
    const paints = new HealthBarPaints()
    expect([0.9, 0.5, 0.1].map((share) => paints.fill(share))).toEqual(
      paints.fills,
    )
  })
})
