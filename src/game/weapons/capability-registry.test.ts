import { describe, expect, it } from 'vitest'
import { CAPABILITY_KINDS, CapabilityRegistry } from './capability-registry.ts'

function createRegistry() {
  return new CapabilityRegistry()
}

describe('CapabilityRegistry', () => {
  it('starts with an empty bucket for every capability kind', () => {
    const registry = createRegistry()

    for (const kind of Object.values(CAPABILITY_KINDS)) {
      expect(registry.list(kind)).toEqual([])
    }
    expect(registry.has(CAPABILITY_KINDS.TRIGGER, 'tap')).toBe(false)
    expect(registry.get(CAPABILITY_KINDS.TRIGGER, 'tap')).toBeUndefined()
  })

  it('registers and resolves a capability by kind and id', () => {
    const registry = createRegistry()
    const capability = { fire: () => 1 }

    registry.register(CAPABILITY_KINDS.TRIGGER, 'tap', capability)

    expect(registry.has(CAPABILITY_KINDS.TRIGGER, 'tap')).toBe(true)
    expect(registry.get(CAPABILITY_KINDS.TRIGGER, 'tap')).toBe(capability)
    expect(registry.require(CAPABILITY_KINDS.TRIGGER, 'tap')).toBe(capability)
    expect(registry.list(CAPABILITY_KINDS.TRIGGER)).toEqual(['tap'])
    expect(registry.has(CAPABILITY_KINDS.DELIVERY, 'tap')).toBe(false)
  })

  it('enforces the contract of every kind', () => {
    const registry = createRegistry()

    expect(() =>
      registry.register(CAPABILITY_KINDS.TRIGGER, 'broken', {}),
    ).toThrow(/fire\(\)/)
    expect(() =>
      registry.register(CAPABILITY_KINDS.DELIVERY, 'broken', { run: () => {} }),
    ).toThrow(/execute\(\)/)
    expect(() =>
      // Deliberately invalid input.
      registry.register(CAPABILITY_KINDS.MODIFIER, 'broken', null!),
    ).toThrow(TypeError)
    expect(() =>
      registry.register(CAPABILITY_KINDS.PAYLOAD, 'broken', { apply: true }),
    ).toThrow(/apply\(\)/)
    expect(() =>
      registry.register(CAPABILITY_KINDS.STATUS, 'broken', {
        create: () => ({}),
        apply: () => {},
        tick: () => {},
      }),
    ).toThrow(/movementScale\(\)/)
  })

  it('rejects duplicates, unknown kinds and empty identifiers', () => {
    const registry = createRegistry()
    registry.register(CAPABILITY_KINDS.TRIGGER, 'tap', { fire: () => 1 })

    expect(() =>
      registry.register(CAPABILITY_KINDS.TRIGGER, 'tap', { fire: () => 1 }),
    ).toThrow(/already registered/)
    expect(() =>
      registry.register('unknown-kind', 'tap', { fire: () => 1 }),
    ).toThrow(RangeError)
    expect(() =>
      registry.register(CAPABILITY_KINDS.TRIGGER, '', { fire: () => 1 }),
    ).toThrow(TypeError)
  })

  it('unregisters through the returned function', () => {
    const registry = createRegistry()
    const unregister = registry.register(CAPABILITY_KINDS.PAYLOAD, 'custom', {
      apply: () => ({ applied: 1 }),
    })

    expect(unregister()).toBe(true)
    expect(unregister()).toBe(false)
    expect(registry.has(CAPABILITY_KINDS.PAYLOAD, 'custom')).toBe(false)
  })

  it('throws from require() for an unknown capability', () => {
    const registry = createRegistry()

    expect(() => registry.require(CAPABILITY_KINDS.STATUS, 'bind')).toThrow(
      /not registered/,
    )
    expect(registry.unregister(CAPABILITY_KINDS.STATUS, 'bind')).toBe(false)
    expect(registry.list('unknown-kind')).toEqual([])
  })

  it('keeps registration order in list()', () => {
    const registry = createRegistry()
    registry.register(CAPABILITY_KINDS.TRIGGER, 'b', { fire: () => 0 })
    registry.register(CAPABILITY_KINDS.TRIGGER, 'a', { fire: () => 0 })
    registry.register(CAPABILITY_KINDS.TRIGGER, 'c', { fire: () => 0 })

    expect(registry.list(CAPABILITY_KINDS.TRIGGER)).toEqual(['b', 'a', 'c'])
  })

  it('disposes every capability and refuses further registration', () => {
    const registry = createRegistry()
    registry.register(CAPABILITY_KINDS.TRIGGER, 'tap', { fire: () => 1 })

    registry.dispose()
    registry.dispose()

    expect(registry.disposed).toBe(true)
    expect(registry.has(CAPABILITY_KINDS.TRIGGER, 'tap')).toBe(false)
    expect(() =>
      registry.register(CAPABILITY_KINDS.TRIGGER, 'tap', { fire: () => 1 }),
    ).toThrow(/disposed/)
  })
})
