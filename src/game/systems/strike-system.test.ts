import { describe, expect, it } from 'vitest'
import { EventBus } from '../core/event-bus.ts'
import { Player } from '../entities/player/player.ts'
import { STRIKES, VISION_SECONDS } from '../data/strikes.ts'
import { StreakSystem } from './progression/streak-system.ts'
import { StrikeSystem } from './strike-system.ts'

function setup(x = 100) {
  const events = new EventBus()
  const player = new Player({ events, position: { x, y: 0, z: 0 } })
  const enemy = {
    position: { x: 0, y: 0, z: 0 },
    height: 2,
    alive: true,
    taken: 0,
    isAttacked(damage: number) {
      this.taken += damage
      return damage
    },
  }
  const levelled: number[] = []
  const strikes = new StrikeSystem({
    heightAt: () => 0,
    events,
    player: () => player,
    enemies: () => [enemy],
    destruction: {
      blast: (_x, _y, _z, _radius, level) => levelled.push(level),
    },
  })
  const run = (seconds: number) => {
    for (let time = 0; time < seconds; time += 0.05) strikes.update(0.05)
  }
  const call = (kind: 'drone' | 'nuke') =>
    strikes.call({ kind, x: 0, z: 0, dx: 1, dz: 0 })
  return { strikes, player, enemy, levelled, run, call }
}

describe('StrikeSystem', () => {
  it('drops the bombs of a drone in a line across the target', () => {
    const { strikes, enemy, levelled, run, call } = setup()
    call('drone')
    expect(strikes.strikes[0].bombs.map(({ target }) => target.x)).toEqual([
      -18, -9, 0, 9, 18,
    ])
    run(12)
    expect(levelled).toHaveLength(5)
    expect(enemy.taken).toBeGreaterThan(STRIKES.drone.damage)
    expect(strikes.strikes).toEqual([])
  })

  it('kills a player right under a bomb, shield or not', () => {
    const { player, run, call } = setup(1)
    player.addGuard(100)
    call('drone')
    run(8)
    expect(player.alive).toBe(false)
  })

  it('throws back a player further out, harder when closer', () => {
    const near = setup(24)
    const far = setup(34)
    for (const { call, run } of [near, far]) {
      call('drone')
      run(6.5)
    }
    expect(near.player.alive).toBe(true)
    expect(near.player.knock!.x).toBeGreaterThan(far.player.knock!.x)
  })

  it('leaves an irradiated zone behind a nuke, then lets it go', () => {
    const { strikes, enemy, run, call } = setup(500)
    call('nuke')
    run(12)
    expect(strikes.zones).toHaveLength(1)
    const before = enemy.taken
    run(2)
    expect(enemy.taken).toBeGreaterThan(before)
    run(60)
    expect(strikes.zones).toEqual([])
  })
})

describe('StreakSystem', () => {
  it('earns one weapon at each level, lost kills aside', () => {
    const streak = new StreakSystem()
    expect(streak.update(0, 19)).toEqual([])
    expect(streak.update(0, 20)).toEqual(['vision'])
    streak.hit()
    expect(streak.count).toBe(0)
    expect(streak.charges).toEqual(['vision'])
    expect(streak.update(0, 120)).toEqual(['drone', 'nuke'])
    expect(streak.next).toBeNull()
  })

  it('spends the best charge first and times the vision', () => {
    const streak = new StreakSystem()
    streak.update(0, 50)
    expect(streak.use()).toBe('drone')
    expect(streak.use()).toBe('vision')
    expect(streak.visionLeft).toBe(VISION_SECONDS)
    expect(streak.use()).toBeNull()
  })

  it('does not count the kills of a strike', () => {
    const streak = new StreakSystem()
    streak.skip(30)
    expect(streak.update(0, 31)).toEqual([])
    expect(streak.count).toBe(1)
  })
})
