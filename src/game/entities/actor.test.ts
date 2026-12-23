import { describe, expect, it } from 'vitest'

import { EventBus } from '../core/event-bus.ts'
import {
  Actor,
  ACTOR_EVENTS,
  type ActorHitEvent,
  type ActorKilledEvent,
} from './actor.ts'

function createActor({ maxHp = 100, id = 1 } = {}) {
  const events = new EventBus()
  const hits: ActorHitEvent[] = []
  const kills: unknown[] = []
  events.on(ACTOR_EVENTS.HIT, (payload: ActorHitEvent) => hits.push(payload))
  events.on(ACTOR_EVENTS.KILLED, (payload) => kills.push(payload))
  const actor = new Actor({ id, type: 'enemy', maxHp, events })
  return { actor, events, hits, kills }
}

describe('Actor', () => {
  it('starts with full health', () => {
    const { actor } = createActor({ maxHp: 60 })

    expect(actor.hp).toBe(60)
    expect(actor.maxHp).toBe(60)
    expect(actor.alive).toBe(true)
  })

  it('validates its construction options', () => {
    const events = new EventBus()

    expect(() => new Actor({ id: 1, type: 'enemy', maxHp: 0, events })).toThrow(
      RangeError,
    )
    // @ts-expect-error -- deliberately missing event bus
    expect(() => new Actor({ id: 1, type: 'enemy', maxHp: 10 })).toThrow(
      TypeError,
    )
  })

  describe('isAttacked', () => {
    it('applies the damage and emits actor-hit after the change', () => {
      const { actor, events, hits } = createActor()
      const source = createActor({ id: 2 }).actor
      let hpSeenByListener: number | null = null
      events.on(ACTOR_EVENTS.HIT, ({ actor: hitActor }: ActorHitEvent) => {
        hpSeenByListener = hitActor.hp
      })

      expect(actor.isAttacked(30, source)).toBe(30)
      expect(actor.hp).toBe(70)
      expect(hits).toEqual([{ actor, damage: 30, source }])
      expect(hpSeenByListener).toBe(70)
    })

    it('defaults the source to null for environmental damage', () => {
      const { actor, hits } = createActor()

      actor.isAttacked(5)

      expect(hits[0].source).toBeNull()
    })

    it('clamps health at zero and reports only the damage applied', () => {
      const { actor, hits } = createActor({ maxHp: 20 })

      expect(actor.isAttacked(50)).toBe(20)
      expect(actor.hp).toBe(0)
      expect(hits[0].damage).toBe(20)
    })

    it('emits actor-killed once, after actor-hit, then dies', () => {
      const { actor, events, kills } = createActor({ maxHp: 10 })
      const order: string[] = []
      events.on(ACTOR_EVENTS.HIT, () => order.push('hit'))
      events.on(ACTOR_EVENTS.KILLED, ({ actor: killed }: ActorKilledEvent) =>
        order.push(killed.alive ? 'killed-before-die' : 'killed-after-die'),
      )
      const source = createActor({ id: 3 }).actor

      actor.isAttacked(10, source)
      actor.isAttacked(10, source)

      expect(order).toEqual(['hit', 'killed-before-die'])
      expect(kills).toEqual([{ actor, source }])
      expect(actor.alive).toBe(false)
    })

    it('ignores re-entrant damage in lethal hit and kill listeners', () => {
      const { actor, events, hits, kills } = createActor({ maxHp: 10 })
      const source = createActor({ id: 3 }).actor
      let reentrantFromHit = null
      let reentrantFromKill = null

      events.on(ACTOR_EVENTS.HIT, () => {
        reentrantFromHit = actor.isAttacked(5, source)
      })
      events.on(ACTOR_EVENTS.KILLED, () => {
        reentrantFromKill = actor.isAttacked(5, source)
      })

      expect(actor.isAttacked(10, source)).toBe(10)
      expect(reentrantFromHit).toBe(0)
      expect(reentrantFromKill).toBe(0)
      expect(hits).toHaveLength(1)
      expect(kills).toHaveLength(1)
      expect(actor.alive).toBe(false)
    })

    it('emits actor-killed once on re-entrant lethal hit', () => {
      const { actor, events, kills } = createActor({ maxHp: 50 })
      const firstSource = createActor({ id: 2 }).actor
      const secondSource = createActor({ id: 3 }).actor

      events.once(ACTOR_EVENTS.HIT, () => {
        actor.isAttacked(30, secondSource)
      })

      expect(actor.isAttacked(20, firstSource)).toBe(20)
      expect(kills).toEqual([{ actor, source: secondSource }])
      expect(actor.alive).toBe(false)
    })

    it('ignores damage on a dead actor', () => {
      const { actor, hits } = createActor()
      actor.die()

      expect(actor.isAttacked(10)).toBe(0)
      expect(actor.hp).toBe(100)
      expect(hits).toHaveLength(0)
    })

    it('ignores damage while immune', () => {
      class ProtectedActor extends Actor {
        isImmune() {
          return true
        }
      }
      const events = new EventBus()
      const hits: unknown[] = []
      events.on(ACTOR_EVENTS.HIT, (payload: ActorHitEvent) =>
        hits.push(payload),
      )
      const actor = new ProtectedActor({
        id: 1,
        type: 'enemy',
        maxHp: 40,
        events,
      })

      expect(actor.isAttacked(10)).toBe(0)
      expect(actor.hp).toBe(40)
      expect(hits).toHaveLength(0)
    })

    it('treats zero damage as a no-op without events', () => {
      const { actor, hits } = createActor()

      expect(actor.isAttacked(0)).toBe(0)
      expect(hits).toHaveLength(0)
    })

    it('rejects negative or non-finite damage', () => {
      const { actor } = createActor()

      expect(() => actor.isAttacked(-1)).toThrow(RangeError)
      expect(() => actor.isAttacked(Number.NaN)).toThrow(RangeError)
      expect(() => actor.isAttacked(Infinity)).toThrow(RangeError)
      expect(actor.hp).toBe(100)
    })
  })

  describe('heal', () => {
    it('restores health up to maxHp and returns the amount restored', () => {
      const { actor } = createActor()
      actor.isAttacked(30)

      expect(actor.heal(20)).toBe(20)
      expect(actor.heal(50)).toBe(10)
      expect(actor.hp).toBe(100)
    })

    it('never revives a dead actor', () => {
      const { actor } = createActor({ maxHp: 10 })
      actor.isAttacked(10)

      expect(actor.heal(10)).toBe(0)
      expect(actor.hp).toBe(0)
      expect(actor.alive).toBe(false)
    })

    it('never revives an actor during lethal hit or kill listeners', () => {
      const { actor, events, kills } = createActor({ maxHp: 10 })
      let healedOnHit = null
      let healedOnKill = null

      events.on(ACTOR_EVENTS.HIT, () => {
        healedOnHit = actor.heal(10)
      })
      events.on(ACTOR_EVENTS.KILLED, () => {
        healedOnKill = actor.heal(10)
      })

      actor.isAttacked(10)

      expect(healedOnHit).toBe(0)
      expect(healedOnKill).toBe(0)
      expect(kills).toHaveLength(1)
      expect(actor.hp).toBe(0)
      expect(actor.alive).toBe(false)
    })

    it('rejects negative or non-finite amounts', () => {
      const { actor } = createActor()

      expect(() => actor.heal(-5)).toThrow(RangeError)
      expect(() => actor.heal(Number.NaN)).toThrow(RangeError)
    })
  })

  it('dies only once', () => {
    const { actor } = createActor()

    actor.die()
    actor.die()

    expect(actor.alive).toBe(false)
  })
})
