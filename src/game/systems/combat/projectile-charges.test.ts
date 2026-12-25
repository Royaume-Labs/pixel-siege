import { describe, expect, it, vi } from 'vitest'
import { ProjectileSystem } from './projectile-system.ts'

const shooter = { id: 'player' }
const round = { x: 0, y: 1, z: 0, vy: -10, life: 2, minY: 0.05 }

describe('charges and bouncing rounds', () => {
  it('waits where a sticking charge landed, then bursts', () => {
    const onImpact = vi.fn()
    const system = new ProjectileSystem({ onImpact })
    system.spawn({ ...round, stick: 1 })

    system.update(0.2)
    expect(onImpact).not.toHaveBeenCalled()
    expect(system.projectiles[0].stuck).toBeDefined()

    system.update(1.1)
    expect(onImpact).toHaveBeenCalledOnce()
    expect(system.projectiles).toHaveLength(0)
  })

  it('bursts a remote charge only for its thrower', () => {
    const onImpact = vi.fn()
    const system = new ProjectileSystem({ onImpact })
    system.spawn({
      ...round,
      stick: 60,
      remote: true,
      source: { attacker: shooter },
    })
    system.update(0.2)

    expect(system.detonate({ id: 'other' })).toBe(false)
    expect(system.detonate(shooter)).toBe(true)
    expect(onImpact).toHaveBeenCalledOnce()
  })

  it('leaves the ground again before bursting', () => {
    const onImpact = vi.fn()
    const system = new ProjectileSystem({ onImpact })
    system.spawn({ ...round, bounces: 1 })

    system.update(0.2)
    expect(onImpact).not.toHaveBeenCalled()
    expect(system.projectiles[0].vy).toBeGreaterThan(0)
  })
})

describe('traps', () => {
  it('waits for a monster to tread on it', () => {
    const onImpact = vi.fn()
    let distance = 10
    const system = new ProjectileSystem({
      onImpact,
      getEnemyViews: () => [
        { x: distance, y: 0, z: 0, radius: 0.4, height: 1.8, dead: false },
      ],
    })
    system.spawn({ ...round, stick: 20, proximity: 1.4 })
    system.update(0.2)
    system.update(0.2)
    expect(onImpact).not.toHaveBeenCalled()

    distance = 1
    system.update(0.2)
    expect(onImpact).toHaveBeenCalledOnce()
  })
})
