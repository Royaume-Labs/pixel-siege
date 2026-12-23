import { describe, expect, it } from 'vitest'
import { MISSILE } from '../data/missile.ts'
import { MISSILE_EVENTS, MissileSystem } from './missile-system.ts'

function setup() {
  const emitted: string[] = []
  const blasts: number[][] = []
  const damage: number[] = []
  const actor = (x: number) => ({
    position: { x, y: 0, z: 0 },
    height: 0,
    isAttacked: (amount: number) => (damage.push(amount), amount),
  })
  const system = new MissileSystem({
    launcher: { x: 0, y: 0, z: 0 },
    halfExtent: 500,
    heightAt: () => 0,
    events: { emit: (name) => emitted.push(name) },
    actors: () => [actor(100), actor(115), actor(400)],
    destruction: { blast: (...args) => void blasts.push(args) },
  })
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += 0.05) system.update(0.05)
  }
  return { system, emitted, blasts, damage, run }
}

describe('MissileSystem', () => {
  it('rejects coordinates off the map and a second launch', () => {
    const { system } = setup()
    expect(system.launch(501, 0)).toBe(false)
    expect(system.launch(Number.NaN, 0)).toBe(false)
    expect(system.launch(100, 0)).toBe(true)
    expect(system.launch(100, 0)).toBe(false)
  })

  it('climbs, flies down on the target, damages by distance and rearms', () => {
    const { system, emitted, blasts, damage, run } = setup()
    system.launch(100, 0)
    run(MISSILE.liftoffSeconds + 0.1)
    expect(system.phase).toBe('flight')
    const end = system.positionAt(system.flightSeconds, { x: 0, y: 0, z: 0 })
    expect(end).toEqual({ x: 100, y: 0, z: 0 })
    run(system.flightSeconds)
    expect(system.phase).toBe('rearming')
    expect(damage).toEqual([MISSILE.damage, MISSILE.damage / 2])
    expect(blasts).toEqual([
      [100, 0, 0, MISSILE.blastRadius, MISSILE.levelRadius],
    ])
    expect(emitted).toEqual([MISSILE_EVENTS.LAUNCHED, MISSILE_EVENTS.EXPLODED])
    run(MISSILE.rearmSeconds)
    expect(system.phase).toBe('ready')
  })
})
