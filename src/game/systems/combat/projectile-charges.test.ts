import { describe, expect, it, vi } from 'vitest'
import { ProjectileSystem } from './projectile-system.ts'
import type { CombatWorld } from './combat-system.ts'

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

describe('blades', () => {
  const monster = { alive: true, position: { x: 0, y: 0, z: -2 } }
  const view = {
    actor: monster,
    x: 0,
    y: 0,
    z: -2,
    radius: 0.4,
    height: 1.8,
    dead: false,
  }

  it('hurts once, then rides the monster it is planted in', () => {
    const onImpact = vi.fn()
    const system = new ProjectileSystem({
      onImpact,
      getEnemyViews: () => [view],
      world: {
        rayWorld: () => null,
        rayEnemies: () => ({ e: view, t: 0.5 }),
      } as unknown as CombatWorld,
    })
    system.spawn({ ...round, vy: 0, vz: -10, lodge: 20 })

    system.update(0.1)
    monster.position.x = 3
    system.update(1)
    expect(onImpact).toHaveBeenCalledOnce()
    expect(system.projectiles[0].x).toBe(3)

    monster.alive = false
    system.update(0.1)
    expect(system.projectiles).toHaveLength(0)
  })

  it('stays where it fell until its time is up', () => {
    const system = new ProjectileSystem()
    system.spawn({ ...round, lodge: 20 })
    system.update(0.2)
    expect(system.projectiles[0].vy).toBe(0)
    system.update(19)
    expect(system.projectiles).toHaveLength(1)
    system.update(2)
    expect(system.projectiles).toHaveLength(0)
  })

  it('tells of each round, and clears the planted ones around a blast', () => {
    const onSpawn = vi.fn()
    const system = new ProjectileSystem({ onSpawn })
    system.spawn({ ...round, stick: 60, remote: true })
    expect(onSpawn).toHaveBeenCalledOnce()

    system.update(0.2)
    system.clearStuck(10, 0, 0)
    expect(system.projectiles).toHaveLength(1)
    system.clearStuck(0, 0, 0, 2)
    expect(system.projectiles).toHaveLength(0)
  })
})
