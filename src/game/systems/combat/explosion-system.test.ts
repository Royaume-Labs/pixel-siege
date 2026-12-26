import { describe, expect, it, vi } from 'vitest'
import { EventBus } from '../../core/event-bus.ts'
import { Actor, ACTOR_EVENTS } from '../../entities/actor.ts'
import { DAMAGE_TYPES, createDamageSource } from '../../weapons/damage.ts'
import { WEAPON_EVENTS } from '../../weapons/weapon-events.ts'
import { ExplosionSystem } from './explosion-system.ts'
import type {
  ExplosionTarget,
} from './explosion-system.ts'
import type { ActorHitEvent } from '../../entities/actor.ts'
import type { DamageSource } from '../../weapons/damage.ts'

function createActor({
  id = 2,
  position = { x: 0, y: 0, z: 0 },
  maxHp = 100,
} = {}) {
  const events = new EventBus()
  const actor = new Actor({ id, type: 'enemy', position, maxHp, events })
  actor.radius = 0.4
  actor.height = 1.8
  return { actor, events }
}

interface SetupOptions {
  enemies?: ExplosionTarget[]
  player?: ExplosionTarget | null
}

interface ExplosionEvent {
  source: DamageSource
  hits: number
  playerHit: boolean
}

function setup({
  enemies = [],
  player = null,
}: SetupOptions = {}) {
  const events = new EventBus()
  const explosions: ExplosionEvent[] = []
  events.on(WEAPON_EVENTS.EXPLOSION, (payload: ExplosionEvent) =>
    explosions.push(payload),
  )
  const system = new ExplosionSystem({
    events,
    getEnemies: () => enemies,
    getPlayer: () => player,
  })
  return { system, events, explosions }
}

const CENTER = Object.freeze({ x: 0, y: 0.72, z: 0 })

describe('ExplosionSystem', () => {
  it('validates the explosion radius', () => {
    const { system } = setup()
    expect(() => system.explode({ x: 0, y: 0, z: 0, radius: 0 })).toThrow(
      RangeError,
    )
    expect(() => system.explode({ x: 0, y: 0, z: 0, radius: -2 })).toThrow(
      RangeError,
    )
    expect(() =>
      system.explode({ x: 0, y: 0, z: 0, radius: Number.NaN }),
    ).toThrow(RangeError)
  })

  it('damages enemies in radius with falloff and knockback', () => {
    const { actor } = createActor({ position: { x: 1, y: 0, z: 0 } })
    const hits: ActorHitEvent[] = []
    const bus = actor.events as EventBus
    bus.on(ACTOR_EVENTS.HIT, (payload: ActorHitEvent) => hits.push(payload))
    const { system } = setup({ enemies: [actor] })

    const summary = system.explode({
      ...CENTER,
      radius: 2,
      damageEnemies: 100,
      source: null,
    })

    // distance 1, radius + actor radius = 2.4 → falloff = 1 - 1 / 2.4
    const falloff = 1 - 1 / 2.4
    const expected = 100 * falloff
    expect(summary.hits).toHaveLength(1)
    expect(summary.hits[0].actor).toBe(actor)
    expect(summary.hits[0].damage).toBeCloseTo(expected)
    expect(summary.hits[0].killed).toBe(false)
    expect(actor.hp).toBeCloseTo(100 - expected)
    expect(hits).toHaveLength(1)
    expect((hits[0].source as DamageSource).damageType).toBe(
      DAMAGE_TYPES.EXPLOSION,
    )
    expect(actor.knock).toEqual({
      x: 7 * falloff,
      z: 0,
      t: 0.25,
    })
  })

  it('ignores enemies outside the blast radius', () => {
    const { actor } = createActor({ position: { x: 3, y: 0, z: 0 } })
    const { system } = setup({ enemies: [actor] })

    const summary = system.explode({
      ...CENTER,
      radius: 2,
      damageEnemies: 100,
    })

    expect(summary.hits).toEqual([])
    expect(actor.hp).toBe(100)
    expect(actor.knock).toBeNull()
  })

  it('skips dead and immune enemies', () => {
    const dead = createActor({ id: 2, position: { x: 0.5, y: 0, z: 0 } })
    dead.actor.alive = false
    const immune = createActor({ id: 3, position: { x: 0.5, y: 0, z: 0 } })
    immune.actor.isImmune = () => true
    const { system } = setup({ enemies: [dead.actor, immune.actor] })

    const summary = system.explode({
      ...CENTER,
      radius: 2,
      damageEnemies: 100,
    })

    expect(summary.hits).toEqual([])
    expect(immune.actor.hp).toBe(100)
  })

  it('does not knock back an enemy killed by the blast', () => {
    const { actor } = createActor({
      position: { x: 0.5, y: 0, z: 0 },
      maxHp: 5,
    })
    const { system } = setup({ enemies: [actor] })

    const summary = system.explode({
      ...CENTER,
      radius: 2,
      damageEnemies: 100,
    })

    expect(summary.hits[0].killed).toBe(true)
    expect(actor.alive).toBe(false)
    expect(actor.knock).toBeNull()
  })

  it('hits every actor at most once per explosion', () => {
    const { actor } = createActor({ position: { x: 0.5, y: 0, z: 0 } })
    const { system } = setup({ enemies: [actor, actor] })

    const first = system.explode({
      ...CENTER,
      radius: 2,
      damageEnemies: 30,
    })
    const second = system.explode({
      ...CENTER,
      radius: 2,
      damageEnemies: 30,
    })

    expect(first.hits).toHaveLength(1)
    expect(second.hits).toHaveLength(1)
    expect(actor.hp).toBeCloseTo(
      100 - first.hits[0].damage - second.hits[0].damage,
    )
  })

  it('damages the player inside the radius with the 2D falloff', () => {
    const player = {
      position: { x: 1, y: 0, z: 0 },
      alive: true,
      hp: 100,
      isAttacked: vi.fn((damage: number) => damage),
    }
    const { system } = setup({ player })

    const summary = system.explode({
      ...CENTER,
      radius: 2,
      damagePlayer: 80,
    })

    expect(player.isAttacked).toHaveBeenCalledTimes(1)
    expect(summary.playerHit).toEqual({
      actor: player,
      damage: 40,
      killed: false,
    })

    player.position.x = 100
    expect(
      system.explode({ ...CENTER, radius: 2, damagePlayer: 80 }).playerHit,
    ).toBeNull()
    expect(player.isAttacked).toHaveBeenCalledTimes(1)
  })

  it('applies the player damage floor and reports a killed player', () => {
    const player = {
      position: { x: 1.99, y: 0, z: 0 },
      alive: true,
      hp: 10,
      isAttacked(damage: number) {
        this.hp = Math.max(0, this.hp - damage)
        if (this.hp === 0) this.alive = false
        return damage
      },
    }
    const { system } = setup({ player })

    const summary = system.explode({
      ...CENTER,
      radius: 2,
      damagePlayer: 100,
    })

    // falloff = clamp(1 - 1.99 / 2, 0.2, 1) = 0.2
    expect(summary.playerHit!.damage).toBeCloseTo(20)
    expect(summary.playerHit!.killed).toBe(true)

    const dead = {
      position: { x: 0, y: 0, z: 0 },
      alive: false,
      isAttacked: vi.fn(),
    }
    const second = setup({ player: dead })
    expect(
      second.system.explode({ ...CENTER, radius: 2, damagePlayer: 10 })
        .playerHit,
    ).toBeNull()
    expect(dead.isAttacked).not.toHaveBeenCalled()
  })

  it('emits an explosion event with the resolved source and summary counts', () => {
    const attacker = { id: 9 }
    const { actor } = createActor({ position: { x: 0.5, y: 0, z: 0 } })
    const player = {
      position: { x: 0.5, y: 0, z: 0 },
      alive: true,
      isAttacked: vi.fn((damage: number) => damage),
    }
    const { system, explosions } = setup({ enemies: [actor], player })
    const source = createDamageSource({
      attacker,
      weaponId: 'rocket',
      rarity: 'rare',
      damageType: DAMAGE_TYPES.PROJECTILE,
    })

    system.explode({
      ...CENTER,
      radius: 5.5,
      damageEnemies: 10,
      damagePlayer: 10,
      source,
    })

    expect(explosions).toHaveLength(1)
    expect(explosions[0]).toMatchObject({
      ...CENTER,
      radius: 5.5,
      hits: 1,
      playerHit: true,
    })
    expect(explosions[0].source).toEqual({
      attacker,
      weaponId: 'rocket',
      rarity: 'rare',
      damageType: DAMAGE_TYPES.EXPLOSION,
    })
  })

  it('accepts a bare actor as the damage source', () => {
    const attacker = { id: 9 }
    const { actor } = createActor({ position: { x: 0.5, y: 0, z: 0 } })
    const { system, explosions } = setup({ enemies: [actor] })

    system.explode({
      ...CENTER,
      radius: 2,
      damageEnemies: 10,
      source: attacker,
    })

    expect(explosions[0].source.attacker).toBe(attacker)
    expect(explosions[0].source.weaponId).toBeNull()
  })

  it('handles an empty blast and resets cleanly', () => {
    const { system, explosions } = setup()

    const summary = system.explode({ ...CENTER, radius: 1 })

    expect(summary).toEqual({ hits: [], playerHit: null })
    expect(explosions[0].hits).toBe(0)
    expect(explosions[0].playerHit).toBe(false)
    expect(() => system.reset()).not.toThrow()
    system.dispose()
    system.dispose()
    expect(system.disposed).toBe(true)
    expect(() => system.reset()).not.toThrow()
  })
})
