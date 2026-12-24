import { describe, expect, it } from 'vitest'
import { EventBus } from '../../core/event-bus.ts'
import { Actor } from '../../entities/actor.ts'
import { CAPABILITY_KINDS } from '../../weapons/capability-registry.ts'
import { createDefaultCapabilityRegistry } from '../../weapons/weapon-arsenal.ts'
import { WEAPON_EVENTS } from '../../weapons/weapon-events.ts'
import { StatusEffectSystem } from './status-effect-system.ts'

function createTarget({ id = 2, alive = true } = {}) {
  const events = new EventBus()
  const actor = new Actor({ id, type: 'enemy', maxHp: 100, events })
  if (!alive) actor.alive = false
  return actor
}

function setup(capabilities = createDefaultCapabilityRegistry()) {
  const events = new EventBus()
  const applied: { statusId: string }[] = []
  const removed: { statusId: string }[] = []
  events.on(WEAPON_EVENTS.STATUS_APPLIED, (payload: { statusId: string }) =>
    applied.push(payload),
  )
  events.on(WEAPON_EVENTS.STATUS_REMOVED, (payload: { statusId: string }) =>
    removed.push(payload),
  )
  const system = new StatusEffectSystem({ capabilities, events })
  return { system, capabilities, events, applied, removed }
}

const CONFIG = Object.freeze({ buildup: 0.25, duration: 1 })

describe('StatusEffectSystem', () => {
  it('requires a capability registry', () => {
    expect(() => new StatusEffectSystem()).toThrow(TypeError)
  })

  it('applies a registered status to a target and emits the fact', () => {
    const { system, applied } = setup()
    const target = createTarget()

    const state = system.apply(target, 'bind', CONFIG, {
      buildup: 0.5,
      weaponId: 'w',
    })

    expect(state!.buildup).toBe(0.5)
    expect(target.statusEffects.has('bind')).toBe(true)
    expect(target.movementScale).toBeCloseTo(1 - 0.75 * 0.5)
    expect(system.hosts.has(target)).toBe(true)
    expect(applied).toHaveLength(1)
    expect(applied[0]).toMatchObject({ target, statusId: 'bind', state })
  })

  it('validates the target and the status identifier', () => {
    const { system } = setup()

    // @ts-expect-error invalid input on purpose
    expect(() => system.apply(null, 'bind')).toThrow(TypeError)
    // @ts-expect-error invalid input on purpose
    expect(() => system.apply({}, 'bind')).toThrow(/statusEffects/)
    // The capability lookup happens only after the target checks.
    expect(() => system.apply(createTarget(), 'missing')).toThrow(
      /not registered/,
    )
  })

  it('ignores dead targets', () => {
    const { system, applied } = setup()
    const target = createTarget({ alive: false })

    expect(system.apply(target, 'bind', CONFIG, { buildup: 1 })).toBeNull()
    expect(target.statusEffects.size).toBe(0)
    expect(system.hosts.size).toBe(0)
    expect(applied).toHaveLength(0)
  })

  it('removes a status immediately and emits the fact', () => {
    const { system, removed } = setup()
    const target = createTarget()
    system.apply(target, 'bind', CONFIG, { buildup: 1 })

    expect(system.remove(target, 'bind')).toBe(true)
    expect(system.remove(target, 'bind')).toBe(false)
    // @ts-expect-error invalid input on purpose
    expect(system.remove(null, 'bind')).toBe(false)
    expect(target.movementScale).toBe(1)
    expect(system.hosts.has(target)).toBe(false)
    expect(removed).toEqual([{ target, statusId: 'bind' }])
  })

  it('ticks the host effects and drops them once expired', () => {
    const { system, removed } = setup()
    const target = createTarget()
    system.apply(target, 'bind', CONFIG, { buildup: 0.25 })

    system.update(0.5)
    expect(target.statusEffects.has('bind')).toBe(true)
    expect(system.hosts.has(target)).toBe(true)
    expect(removed).toEqual([])

    system.update(0.6)
    expect(target.statusEffects.size).toBe(0)
    expect(system.hosts.size).toBe(0)
    expect(removed).toEqual([{ target, statusId: 'bind' }])
  })

  it('clears the effects of a dead host and releases it', () => {
    const { system, removed } = setup()
    const target = createTarget()
    system.apply(target, 'bind', CONFIG, { buildup: 1 })
    target.alive = false

    system.update(0.1)

    expect(target.statusEffects.size).toBe(0)
    expect(system.hosts.size).toBe(0)
    expect(removed).toEqual([])
  })

  it('ticks several hosts independently', () => {
    const { system } = setup()
    const first = createTarget({ id: 2 })
    const second = createTarget({ id: 3 })
    system.apply(first, 'bind', { buildup: 0.25, duration: 0.5 })
    system.apply(second, 'bind', { buildup: 0.25, duration: 2 })

    system.update(0.6)

    expect(first.statusEffects.has('bind')).toBe(false)
    expect(second.statusEffects.has('bind')).toBe(true)
    expect(system.hosts.size).toBe(1)
    expect(system.hosts.has(second)).toBe(true)
  })

  it('resolves a custom status capability registered from outside', () => {
    const capabilities = createDefaultCapabilityRegistry()
    capabilities.register(CAPABILITY_KINDS.STATUS, 'chill', {
      create: () => ({ remaining: 0 }),
      apply(state: { remaining: number }, config: { duration: number }) {
        state.remaining = config.duration ?? 3
      },
      tick(state: { remaining: number }, _config: unknown, dt: number) {
        state.remaining -= dt
      },
      movementScale: () => 0.6,
      active: (state: { remaining: number }) => state.remaining > 0,
    })
    const { system, removed } = setup(capabilities)
    const target = createTarget()

    system.apply(target, 'chill', { duration: 1 })
    expect(target.movementScale).toBe(0.6)

    system.update(1.5)

    expect(target.statusEffects.size).toBe(0)
    expect(removed).toHaveLength(1)
    expect(removed[0].statusId).toBe('chill')
  })

  it('refuses to apply after disposal and resets cleanly', () => {
    const { system } = setup()
    const target = createTarget()
    system.apply(target, 'bind', CONFIG, { buildup: 0.5 })

    system.reset()
    expect(target.statusEffects.size).toBe(0)
    expect(system.hosts.size).toBe(0)

    system.dispose()
    system.dispose()
    expect(system.disposed).toBe(true)
    expect(() => system.apply(target, 'bind', CONFIG)).toThrow(/disposed/)
    expect(() => system.update(1)).not.toThrow()
  })
})
