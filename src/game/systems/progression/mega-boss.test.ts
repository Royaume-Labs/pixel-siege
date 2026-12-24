import { describe, expect, it } from 'vitest'
import { EventBus } from '../../core/event-bus.ts'
import { hashSeed, SeededRandom } from '../../core/rng.ts'
import { MEGA_BOSSES, MEGA_BOSS_TUNING } from '../../data/mega-bosses.ts'
import { WAVES } from '../../data/waves.ts'
import { MegaBoss } from '../../entities/enemy/mega-boss.ts'
import { Player } from '../../entities/player/player.ts'
import { EnemySystem } from '../enemies/enemy-system.ts'
import { createEnemyRegistry } from '../enemies/enemy-registry.ts'
import { createBoxWorld } from '../player/player-test-world.ts'
import { megaBossOf, waveLineup, waveQueue } from './progression-system.ts'

function setup() {
  const events = new EventBus()
  const player = new Player({ events, position: { x: 0, y: 0, z: 0 } })
  const rng = new SeededRandom(hashSeed('boss'))
  const enemies = new EnemySystem({
    events,
    world: createBoxWorld(),
    getPlayer: () => player,
    random: () => rng.next(),
  })
  const run = (seconds: number) => {
    for (let i = 0; i < seconds * 20; i++) enemies.update(0.05)
  }
  const boss = enemies.spawn('gravedigger', { x: 20, z: 0 }, 10) as MegaBoss
  run(1)
  return { enemies, boss, run }
}

describe('wave variety', () => {
  it('never features the same kind twice in a row, up to wave 500', () => {
    for (let wave = 2; wave <= WAVES.total; wave++) {
      expect(waveLineup(wave)[0]).not.toBe(waveLineup(wave - 1)[0])
    }
  })

  it('features every monster of a tier before the next one', () => {
    WAVES.tiers.forEach(({ fromWave, kinds }, i) => {
      const end = WAVES.tiers[i + 1]?.fromWave ?? fromWave + kinds.length
      const seen = new Set<string>()
      for (let wave = fromWave; wave < end; wave++) {
        for (const kind of waveLineup(wave)) seen.add(kind)
      }
      expect([...seen]).toEqual(expect.arrayContaining([...kinds]))
    })
  })

  it('escalates from simple infected to demons', () => {
    expect(waveLineup(1)).toContain('grunt')
    expect(waveLineup(5)).not.toContain('brute')
    expect(waveLineup(30)).toContain('burning-one')
    expect(waveLineup(30)).toHaveLength(5)
  })

  it('only draws registered kinds', () => {
    const registry = createEnemyRegistry()
    for (const { kinds } of WAVES.tiers) {
      expect(registry.ids()).toEqual(expect.arrayContaining([...kinds]))
    }
    for (const [id, { boss }] of Object.entries(MEGA_BOSSES)) {
      expect(registry.ids()).toEqual(expect.arrayContaining([id, boss.minion]))
    }
  })

  it('caps the heavy monsters of a wave', () => {
    const registry = createEnemyRegistry()
    for (let wave = 1; wave <= 60; wave++) {
      if (megaBossOf(wave)) continue
      const queue = waveQueue(wave, 1, () => 0.1)
      const heavy = queue.filter((kind) => registry.get(kind).heavy).length
      expect(heavy).toBeLessThanOrEqual(queue.length * 0.35)
    }
  })
})

describe('mega bosses', () => {
  it('lead every tenth wave, a different one until the list starts over', () => {
    expect(megaBossOf(9)).toBeNull()
    const kinds = Object.keys(MEGA_BOSSES)
    kinds.forEach((kind, i) => {
      expect(waveQueue((i + 1) * 10, 1, () => 0.5)[0]).toBe(kind)
    })
    expect(megaBossOf((kinds.length + 1) * 10)).toBe(kinds[0])
  })

  it('come back with more health on the second round', () => {
    const { enemies, boss } = setup()
    const again = enemies.spawn('gravedigger', { x: 30, z: 0 }, 110)
    // Both are past neither cap: only waves and the cycle differ.
    expect(again.maxHp).toBeGreaterThan(boss.maxHp * 1.4)
  })

  it('stop at each stage and are immune while changing', () => {
    const { boss, run } = setup()
    const third = boss.maxHp / 3
    boss.isAttacked(1e9)
    expect(boss.hp).toBeCloseTo(2 * third)
    expect(boss.stage).toBe(1)
    expect(boss.isAttacked(100)).toBe(0)
    run(MEGA_BOSS_TUNING.guardTime + 0.1)
    expect(boss.isAttacked(100)).toBeCloseTo(65)
    boss.isAttacked(1e9)
    expect(boss.hp).toBeCloseTo(third)
    run(MEGA_BOSS_TUNING.guardTime + 0.1)
    expect(boss.isAttacked(100)).toBeCloseTo(45)
    boss.isAttacked(1e9)
    expect(boss.alive).toBe(false)
  })

  it('call more minions at later stages, within their cap', () => {
    const { enemies, boss, run } = setup()
    const minions = () =>
      enemies.enemies.filter((enemy) => enemy.summonedBy === boss.id)
    run(MEGA_BOSS_TUNING.firstSummonDelay)
    expect(minions()).toHaveLength(5)
    expect(minions()[0].kind).toBe('gravedigger-spawn')
    boss.isAttacked(1e9)
    run(0.1)
    expect(minions()).toHaveLength(13)
    run(60)
    expect(minions()).toHaveLength(MEGA_BOSS_TUNING.maxMinions)
  })
})
