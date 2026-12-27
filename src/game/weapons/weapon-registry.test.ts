import { describe, expect, it } from 'vitest'
import { CAPABILITY_KINDS, CapabilityRegistry } from '@/game/weapons/capability-registry'
import { defineWeapon } from '@/game/weapons/weapon-definition'
import type { WeaponDefinition } from '@/game/weapons/types'
import { WeaponRegistry } from '@/game/weapons/weapon-registry'
import { createDefaultCapabilityRegistry } from '@/game/weapons/weapon-arsenal'

function createRegistry() {
  return new WeaponRegistry({ capabilities: createDefaultCapabilityRegistry() })
}

function simpleDefinition(id: string, overrides = {}) {
  return defineWeapon({
    id,
    stats: { damage: 10, cooldown: 0.2, mag: 10, ammoMax: 40, reload: 1 },
    trigger: { type: 'tap' },
    delivery: { type: 'hitscan' },
    ...overrides,
  })
}

describe('WeaponRegistry', () => {
  it('requires a capability registry', () => {
    expect(() => new WeaponRegistry()).toThrow(TypeError)
    expect(() => new WeaponRegistry({})).toThrow(/capability registry/)
  })

  it('registers, lists and resolves weapon definitions', () => {
    const registry = createRegistry()
    const definition = simpleDefinition('custom-gun')

    registry.register(definition)

    expect(registry.has('custom-gun')).toBe(true)
    expect(registry.get('custom-gun')).toBe(definition)
    expect(registry.require('custom-gun')).toBe(definition)
    expect(registry.list()).toEqual(['custom-gun'])
  })

  it('rejects duplicate ids, invalid definitions and unknown ids', () => {
    const registry = createRegistry()
    registry.register(simpleDefinition('custom-gun'))

    expect(() => registry.register(simpleDefinition('custom-gun'))).toThrow(/already registered/)
    // Deliberately invalid definitions.
    expect(() => registry.register(null!)).toThrow(TypeError)
    expect(() => registry.register({ id: '' } as WeaponDefinition)).toThrow(TypeError)
    expect(() => registry.require('missing')).toThrow(RangeError)
    expect(registry.unregister('missing')).toBe(false)
  })

  it('validates every capability referenced by a definition at registration', () => {
    const registry = createRegistry()

    expect(() =>
      registry.register(
        simpleDefinition('bad-trigger', {
          trigger: { type: 'unknown' },
        }),
      ),
    ).toThrow(/Unknown trigger capability "unknown"/)
    expect(() =>
      registry.register(
        simpleDefinition('bad-delivery', {
          delivery: { type: 'unknown' },
        }),
      ),
    ).toThrow(/Unknown delivery capability "unknown"/)
    expect(() =>
      registry.register(
        simpleDefinition('bad-modifier', {
          modifiers: [{ type: 'unknown' }],
        }),
      ),
    ).toThrow(/Unknown modifier capability "unknown"/)
    expect(() =>
      registry.register(
        simpleDefinition('bad-payload', {
          payload: [{ type: 'unknown' }],
        }),
      ),
    ).toThrow(/Unknown payload capability "unknown"/)
    expect(registry.list()).toEqual([])
  })

  it('creates runtime instances with rarity, ammo factor and mods', () => {
    const registry = createRegistry()
    registry.register(simpleDefinition('custom-gun'))

    const runtime = registry.createInstance('custom-gun', {
      rarityIdx: 2,
      ammoFactor: 0.5,
      mods: ['bigmag'],
    })

    expect(runtime.id).toBe('custom-gun')
    expect(runtime.rarity.id).toBe('rare')
    expect(runtime.damageMul).toBe(1.26)
    // Math.round(10 * 1.4 * max(1, 1.26 * 0.5 + 0.5)) = Math.round(15.82) = 16
    expect(runtime.magSize).toBe(16)
    // Math.round(40 * 0.5 * 1.4) = 28
    expect(runtime.ammo).toBe(28)
    expect(runtime).not.toBe(registry.createInstance('custom-gun', { rarityIdx: 2 }))
    expect(registry.damageOf(runtime, ['hawk'])).toBeCloseTo(10 * 1.26 * 1.15)
  })

  it('accepts capabilities registered on the shared capability registry before building', () => {
    const capabilities = new CapabilityRegistry()
    const registry = new WeaponRegistry({ capabilities })
    capabilities.register(CAPABILITY_KINDS.TRIGGER, 'tap', {
      fire: () => 1,
    })
    capabilities.register(CAPABILITY_KINDS.DELIVERY, 'stream', {
      execute: () => ({ hit: true }),
    })
    capabilities.register(CAPABILITY_KINDS.PAYLOAD, 'glue', {
      apply: () => ({ knocked: true }),
    })

    registry.register(
      simpleDefinition('glue-gun', {
        delivery: { type: 'stream' },
        payload: [{ type: 'glue' }],
      }),
    )

    expect(registry.has('glue-gun')).toBe(true)
  })

  it('disposes its definitions and refuses further registration', () => {
    const registry = createRegistry()
    registry.register(simpleDefinition('custom-gun'))

    registry.dispose()
    registry.dispose()

    expect(registry.disposed).toBe(true)
    expect(registry.has('custom-gun')).toBe(false)
    expect(() => registry.register(simpleDefinition('other'))).toThrow(/disposed/)
  })
})
