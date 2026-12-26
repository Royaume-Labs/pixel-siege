import { describe, expect, it } from 'vitest'
import { EventBus } from '../../core/event-bus.ts'
import { hashSeed, SeededRandom } from '../../core/rng.ts'
import { DIFFICULTIES } from '../../data/difficulties.ts'
import { ENEMIES } from '../../data/enemies.ts'
import { ACTOR_EVENTS } from '../../entities/actor.ts'
import { Player } from '../../entities/player/player.ts'
import { createBoxWorld, createBox } from '../player/player-test-world.ts'
import { createEnemyBehaviourRegistry } from './enemy-behaviours.ts'
import { createEnemyRegistry, EnemyRegistry } from './enemy-registry.ts'
import { ENEMY_EVENTS, EnemySystem } from './enemy-system.ts'
import type { EnemySystemOptions } from './enemy-system.ts'

const DT = 0.05

function setup(
  options: Partial<EnemySystemOptions> = {},
  box: ReturnType<typeof createBox> | null = null,
) {
  const events = new EventBus()
  const player = new Player({ events, position: { x: 0, y: 0, z: 0 } })
  const rng = new SeededRandom(hashSeed('enemy:test'))
  const system = new EnemySystem({
    events,
    world: createBoxWorld({ box }),
    getPlayer: () => player,
    random: () => rng.next(),
    ...options,
  })
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += DT) system.update(DT)
  }
  return { events, player, system, run }
}

describe('EnemyRegistry', () => {
  it('holds the five legacy archetypes with their legacy values', () => {
    const registry = createEnemyRegistry()
    expect(registry.ids().slice(0, 5)).toEqual(Object.keys(ENEMIES))
    expect(registry.get('brute')).toMatchObject(ENEMIES.brute)
  })

  it('rejects duplicates, unknown ids and invalid values', () => {
    const registry = createEnemyRegistry()
    const grunt = registry.get('grunt')
    expect(() => registry.register(grunt)).toThrow(RangeError)
    expect(() => registry.get('nothing')).toThrow(RangeError)
    expect(() => new EnemyRegistry().register({ ...grunt, speed: 0 })).toThrow(
      RangeError,
    )
  })

  it('scales stats with difficulty and wave', () => {
    const enemy = createEnemyRegistry().create('grunt', {
      id: 2,
      position: { x: 0, y: 0, z: 0 },
      difficulty: DIFFICULTIES.hard,
      wave: 3,
      events: new EventBus(),
      random: () => 0.5,
    })
    expect(enemy.maxHp).toBeCloseTo(62 * 1.2 * 1.14)
    expect(enemy.speed).toBeCloseTo(3.5 * 1.08 * 1.024)
    expect(enemy.damage).toBeCloseTo(10 * 1.2)
  })
})

describe('EnemySystem', () => {
  it('holds still while spawning, then chases the player', () => {
    const { system, run } = setup()
    const enemy = system.spawn('runner', { x: 10, z: 0 })
    run(0.5)
    expect(enemy.position.x).toBe(10)
    run(0.5)
    expect(enemy.position.x).toBeLessThan(10)
    expect(enemy.state).toBe('moving')
  })

  it('hurts the player in melee once per cooldown', () => {
    const { system, player, run } = setup()
    system.spawn('grunt', { x: 1, z: 0 })
    run(1.6)
    expect(player.maxHp - player.hp).toBe(10)
    expect(player.invuln).toBeGreaterThan(0)
  })

  it('reduces damage with the hardened mod', () => {
    const { system, player, run } = setup()
    player.mods = ['hardened']
    system.spawn('grunt', { x: 1, z: 0 })
    run(1.6)
    expect(player.maxHp - player.hp).toBe(7.5)
  })

  it.each(['spitter', 'drone'])(
    'lets a %s hit the player from afar',
    (kind) => {
      const { system, player, run, events } = setup()
      let fired = 0
      events.on(ENEMY_EVENTS.ORB_FIRED, () => fired++)
      system.spawn(kind, { x: 8, z: 0 })
      run(6)
      expect(fired).toBeGreaterThan(0)
      expect(player.hp).toBeLessThan(player.maxHp)
    },
  )

  it('keeps a body out of the player it is shoved into', () => {
    const { system, player, run } = setup()
    const enemy = system.spawn('grunt', { x: 0.3, z: 0 })
    run(1.6)
    const distance = Math.hypot(
      enemy.position.x - player.position.x,
      enemy.position.z - player.position.z,
    )
    expect(distance).toBeGreaterThanOrEqual(enemy.radius + 0.79)
    expect(player.hp).toBeLessThan(player.maxHp)
  })

  it('hurts a player running into it, once, without waiting for a swing', () => {
    const { system, player, run } = setup()
    const enemy = system.spawn('grunt', { x: 20, z: 0 })
    run(0.6)
    const gap = enemy.radius + 0.8
    player.position.x = enemy.position.x - gap
    player.position.z = enemy.position.z
    enemy.attackCd = 5
    run(0.2)
    expect(player.maxHp - player.hp).toBeGreaterThan(0)
    const hp = player.hp
    run(0.5)
    expect(player.hp).toBe(hp)
  })

  it('does not shoot through a wall', () => {
    const wall = createBox({
      minx: 3,
      maxx: 4,
      miny: 0,
      maxy: 20,
      minz: -30,
      maxz: 30,
    })
    const { system, player, run } = setup({}, wall)
    system.spawn('spitter', { x: 8, z: 0 })
    run(6)
    expect(system.orbs).toHaveLength(0)
    expect(player.hp).toBe(player.maxHp)
  })

  it('ignores damage during spawn protection, then dies once', () => {
    const { system, player, run, events } = setup()
    player.mods = ['vampire']
    player.isAttacked(20)
    const killed: unknown[] = []
    events.on(ENEMY_EVENTS.KILLED, (event) => killed.push(event))
    const enemy = system.spawn('grunt', { x: 20, z: 0 })
    expect(enemy.isAttacked(500)).toBe(0)
    run(0.4)
    enemy.isAttacked(500)
    enemy.isAttacked(500)
    expect(killed).toEqual([{ enemy, score: 100, corpseTime: 1.6 }])
    expect(system.kills).toBe(1)
    expect(player.hp).toBe(player.maxHp - 20 + 8)
    run(DT)
    expect(system.enemies).toHaveLength(0)
  })

  it('removes at least one health point per hit', () => {
    const { system, run } = setup()
    const enemy = system.spawn('grunt', { x: 20, z: 0 })
    run(0.4)
    expect(enemy.isAttacked(0.2)).toBe(1)
  })

  it('runs a registered behaviour for a new archetype', () => {
    const registry = createEnemyRegistry()
    registry.register({
      ...registry.get('grunt'),
      id: 'idler',
      behaviours: ['idle'],
    })
    let updates = 0
    const behaviours = createEnemyBehaviourRegistry().register({
      id: 'idle',
      update: () => updates++,
    })
    const { system, run } = setup({ registry, behaviours })
    system.spawn('idler', { x: 5, z: 0 })
    run(1)
    expect(updates).toBeGreaterThan(0)
  })

  it('stops listening once disposed', () => {
    const { system, events } = setup()
    const enemy = system.spawn('grunt', { x: 5, z: 0 })
    system.dispose()
    events.emit(ACTOR_EVENTS.KILLED, { actor: enemy })
    expect(system.kills).toBe(0)
    expect(system.enemies).toHaveLength(0)
  })
})
